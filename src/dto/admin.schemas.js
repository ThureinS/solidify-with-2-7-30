const { z } = require('zod');

const listUsersQuerySchema = z.object({
  q: z.string().trim().max(200).optional(), // searched in the email
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { listUsersQuerySchema };
