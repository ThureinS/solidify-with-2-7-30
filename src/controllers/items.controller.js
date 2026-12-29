const itemsService = require('../services/items.service');
const { toItemSummary, toItemDetail } = require('../dto/item.mappers');
const redis = require('../lib/redis');

const DUE_ITEMS_CACHE_TTL_SECONDS = 300;

async function createItem(req, res, next) {
  try {
    const item = await itemsService.createItem(req.userId, req.body);
    res.status(201).json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function listItems(req, res, next) {
  try {
    const { page, limit } = req.validatedQuery;
    const { items, total } = await itemsService.listItems(req.userId, req.validatedQuery);
    res.json({ items: items.map(toItemSummary), page, limit, total });
  } catch (err) {
    next(err);
  }
}

async function getItem(req, res, next) {
  try {
    const item = await itemsService.getItemById(req.userId, req.params.id);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const item = await itemsService.updateItem(req.userId, req.params.id, req.body);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function deleteItem(req, res, next) {
  try {
    await itemsService.softDeleteItem(req.userId, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function restoreItem(req, res, next) {
  try {
    const item = await itemsService.restoreItem(req.userId, req.params.id);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function undoLastAction(req, res, next) {
  try {
    const item = await itemsService.undoLastAction(req.userId, req.params.id);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function listUpcoming(req, res, next) {
  try {
    res.json({ days: await itemsService.listUpcomingDays(req.userId, req.validatedQuery.date) });
  } catch (err) {
    next(err);
  }
}

// "Due items" is the read a user hits at the start of every review session,
// so it's the one worth a cache-on-failure fallback: if the database read
// itself fails (down/timed out), serve the last known-good list from Redis
// instead of a hard error. This is NOT a cache-aside/read-through cache --
// the database is still hit on every request; Redis is only ever read when
// the database read throws.
async function listDue(req, res, next) {
  const cacheKey = `due-items:${req.userId}:${req.validatedQuery.date}`;
  try {
    const items = await itemsService.listDueItems(req.userId, req.validatedQuery.date);
    const payload = items.map(toItemDetail);
    if (redis) redis.set(cacheKey, JSON.stringify(payload), 'EX', DUE_ITEMS_CACHE_TTL_SECONDS).catch(() => {});
    res.json(payload);
  } catch (err) {
    if (redis) {
      const cached = await redis.get(cacheKey).catch(() => null);
      if (cached) {
        console.error('listDue: database read failed, serving cached fallback', err);
        res.set('X-Cache', 'stale-fallback');
        return res.json(JSON.parse(cached));
      }
    }
    next(err);
  }
}

async function reviewItem(req, res, next) {
  try {
    const item = await itemsService.reviewItem(req.userId, req.params.id, req.body.date, req.body.grade);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function getItemCurve(req, res, next) {
  try {
    const curve = await itemsService.getRetrievabilityCurve(req.userId, req.params.id, req.validatedQuery.date);
    res.json(curve);
  } catch (err) {
    next(err);
  }
}

async function skipItem(req, res, next) {
  try {
    const item = await itemsService.skipItem(req.userId, req.params.id, req.body.date);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function resetItem(req, res, next) {
  try {
    const item = await itemsService.resetItem(req.userId, req.params.id, req.body.date);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function switchMode(req, res, next) {
  try {
    const item = await itemsService.switchItemMode(req.userId, req.params.id, req.body);
    res.json(toItemDetail(item));
  } catch (err) {
    next(err);
  }
}

async function getStats(req, res, next) {
  try {
    res.json(await itemsService.getStats(req.userId, req.validatedQuery.date));
  } catch (err) {
    next(err);
  }
}

async function reviewHistory(req, res, next) {
  try {
    const { year: queryYear, date } = req.validatedQuery;
    const year = queryYear ?? new Date().getFullYear();
    const days = await itemsService.getReviewHistory(req.userId, year);
    // currentStreak only means anything with a real "today" to anchor it --
    // omit it for callers that don't pass one, rather than silently
    // defaulting to the server clock (see reviewHistoryQuerySchema).
    const currentStreak = date ? await itemsService.getCurrentStreak(req.userId, date) : undefined;
    res.json({ year, days, currentStreak });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createItem,
  listItems,
  getItem,
  updateItem,
  deleteItem,
  restoreItem,
  undoLastAction,
  listDue,
  listUpcoming,
  reviewItem,
  getItemCurve,
  skipItem,
  resetItem,
  switchMode,
  getStats,
  reviewHistory,
};
