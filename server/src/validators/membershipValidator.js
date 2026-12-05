const { z } = require("zod");

const createMembershipSchema = z.object({
  studentId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  planId: z.string().regex(/^[a-fA-F0-9]{24}$/),
});

const activateMembershipSchema = z.object({
  paymentMode: z.enum(["cash", "manual_upi"]),
  paymentReference: z.string().trim().max(100).optional(),
});

module.exports = {
  createMembershipSchema,
  activateMembershipSchema,
};