const { z } = require("zod");

const createPlanSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  feePaise: z.number().int().positive().max(100000000),
});

const updatePlanSchema = createPlanSchema.partial();

const planStatusSchema = z.object({
  isActive: z.boolean(),
});

module.exports = {
  createPlanSchema,
  updatePlanSchema,
  planStatusSchema,
};