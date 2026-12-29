const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');
const authRoutes = require('./routes/auth.routes');
const buildItemsRouter = require('./routes/items.routes');
const adminRoutes = require('./routes/admin.routes');
const buildExportRouter = require('./routes/export.routes');
const demoRoutes = require('./routes/demo.routes');
const redis = require('./lib/redis');
const requireAuth = require('./middleware/auth');
const generalRateLimit = require('./middleware/generalRateLimit');
const { errorHandler } = require('./middleware/errorHandler');

const openapiDocument = yaml.load(fs.readFileSync(path.join(__dirname, '../openapi.yaml'), 'utf8'));

// swagger-ui-express normally serves its CSS/JS from the swagger-ui-dist
// package on disk, but Vercel's build doesn't reliably include those files
// in the deployed function bundle (confirmed: they 200 with the wrong
// content-type, silently falling through to our own catch-all handler
// instead of 404ing). Loading them from a CDN instead sidesteps needing
// those files to exist in the bundle at all. Version pinned to match the
// installed swagger-ui-dist exactly, to avoid a template/asset mismatch.
const swaggerUiDistVersion = require('swagger-ui-dist/package.json').version;
const swaggerCdnBase = `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${swaggerUiDistVersion}`;
const swaggerOptions = {
  customCssUrl: `${swaggerCdnBase}/swagger-ui.css`,
  customJs: [`${swaggerCdnBase}/swagger-ui-bundle.js`, `${swaggerCdnBase}/swagger-ui-standalone-preset.js`],
};

const app = express();

// The frontend (a separate origin -- Vite dev server locally, its own
// deployed URL in prod) needs the browser's permission to call this API.
// CORS_ORIGIN is a comma-separated allowlist; defaults to the Vite dev
// server port so local frontend dev works with zero config.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());
// maxAge: the browser remembers a passed CORS check (the OPTIONS "preflight"
// request) for 10 minutes, instead of repeating it before every call.
// Each preflight is a full round trip to the server (U19).
app.use(cors({ origin: allowedOrigins, maxAge: 600 }));

// The log gets the path without the part after "?". A search puts words from
// somebody's own notes there (GET /items?q=...).
morgan.token('url', (req) => req.originalUrl.split('?')[0]);
app.use(morgan('dev'));
app.use(express.json({ limit: '64kb' }));
app.use(generalRateLimit);

// Swagger UI renders inline <script>/<style> tags that helmet's default
// Content-Security-Policy would block. Mounted before the global helmet()
// below so this route only ever gets the relaxed instance -- once helmet()
// has already set the strict CSP header for a request, a second helmet
// call further down the chain can't un-set it.
app.use(
  '/api/v1/docs',
  helmet({ contentSecurityPolicy: false }),
  swaggerUi.serve,
  swaggerUi.setup(openapiDocument, swaggerOptions),
);

app.use(helmet());

app.get('/api/v1/health', async (req, res) => {
  // Ping Redis so this endpoint doubles as proof the connection works.
  // The client uses enableOfflineQueue:false, so ping() rejects fast when Redis
  // is down instead of hanging -- the catch below then reports 'down'. When
  // REDIS_URL is unset (prod has no Redis yet) the client is null -> 'not-configured'.
  let redisStatus = 'not-configured';
  if (redis) {
    redisStatus = 'down';
    try {
      if ((await redis.ping()) === 'PONG') redisStatus = 'up';
    } catch {
      // leave redisStatus = 'down'
    }
  }
  res.json({ status: 'ok', redis: redisStatus });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/items', buildItemsRouter(requireAuth));
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/export', buildExportRouter(requireAuth));
app.use('/api/v1/demo', demoRoutes);

// 404 for any route we haven't defined
app.use((req, res) => {
  res.status(404).json({ error: { message: 'Not found', code: 'NOT_FOUND' } });
});

// Always last: formats every error into the single standard shape
app.use(errorHandler);

module.exports = app;
