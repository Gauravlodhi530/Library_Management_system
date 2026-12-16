const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      unique: true,
      sparse: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    membership: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Membership",
      required: true,
      index: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "INR",
    },

    method: {
      type: String,
      enum: ["cash", "manual_upi", "online"],
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },

    reference: {
      type: String,
      default: null,
      trim: true,
    },

    gateway: {
      orderId: { type: String, default: null },
      paymentId: { type: String, default: null },
      signature: { type: String, default: null },
    },

    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    refund: {
      amountPaise: { type: Number, default: 0 },
      reference: { type: String, default: null },
      refundedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

paymentSchema.index({ "gateway.orderId": 1 }, { sparse: true });
paymentSchema.index({ "gateway.paymentId": 1 }, { sparse: true });
paymentSchema.index({ student: 1, createdAt: -1 });


module.exports = mongoose.model("Payment", paymentSchema);