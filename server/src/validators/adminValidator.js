const { z } = require("zod");

const setupAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
  setupKey: z.string().min(1),
});

const loginAdminSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72),
});

module.exports = {
  setupAdminSchema,
  loginAdminSchema,
};