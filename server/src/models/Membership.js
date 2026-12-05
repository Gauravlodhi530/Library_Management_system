const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },

    // Preserve the plan details even if its fee changes later.
    planSnapshot: {
      name: { type: String, required: true },
      feePaise: { type: Number, required: true },
      durationMonths: { type: Number, default: 1 },
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 0,
    },

    startDate: {
      type: Date,
      default: null,
    },

    // Exclusive expiry boundary: membership is valid before this time.
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: ["pending", "active", "scheduled", "expired", "cancelled"],
      default: "pending",
      index: true,
    },

    payment: {
      mode: {
        type: String,
        enum: ["cash", "manual_upi", "online", null],
        default: null,
      },

      reference: {
        type: String,
        trim: true,
        default: null,
      },

      confirmedAt: {
        type: Date,
        default: null,
      },
    },

    previousMembership: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Membership",
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  { timestamps: true }
);

membershipSchema.index({ student: 1, createdAt: -1 });
membershipSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.model("Membership", membershipSchema);