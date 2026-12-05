const { z } = require("zod");

const manualPaymentSchema = z.object({
  membershipId: z.string().regex(/^[a-fA-F0-9]{24}$/),

  method: z.enum(["cash", "manual_upi"]),

  reference: z.string().trim().max(100).optional(),
});

const onlineOrderSchema = z.object({
  membershipId: z.string().regex(/^[a-fA-F0-9]{24}$/),
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

module.exports = {
  manualPaymentSchema,
  onlineOrderSchema,
  verifyPaymentSchema,
};