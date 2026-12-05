const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const Membership = require("../models/Membership");
const Student = require("../models/Student");
const { calculateExpiry } = require("../utils/membershipDate");

const confirmPayment = async ({
  paymentId,
  reference,
  confirmedBy = null,
  gatewayPaymentId = null,
  signature = null,
}) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const payment = await Payment.findById(paymentId).session(session);

      if (!payment) {
        throw new Error("Payment record not found");
      }

      // Webhook and verification requests can both arrive.
      // A paid payment must never activate the membership twice.
      if (payment.status === "paid") {
        result = payment;
        return;
      }

      if (payment.status !== "pending") {
        throw new Error("Payment is not pending");
      }

      const membership = await Membership.findById(
        payment.membership
      ).session(session);

      if (!membership || membership.status !== "pending") {
        throw new Error("Membership is not pending");
      }

      const student = await Student.findById(
        payment.student
      ).session(session);

      if (!student || student.status !== "active" || student.archivedAt) {
        throw new Error("Student is inactive or unavailable");
      }

      const now = new Date();

      const previous = await Membership.findOne({
        student: student._id,
        status: { $in: ["active", "scheduled"] },
        expiresAt: { $gt: now },
      })
        .sort({ expiresAt: -1 })
        .session(session);

      const startDate = previous ? previous.expiresAt : now;

      const expiresAt = calculateExpiry(
        startDate,
        membership.planSnapshot.durationMonths
      );

      membership.startDate = startDate;
      membership.expiresAt = expiresAt;
      membership.status = startDate > now ? "scheduled" : "active";
      membership.previousMembership = previous?._id || null;

      membership.payment = {
        mode: payment.method,
        reference: reference || null,
        confirmedAt: now,
      };

      await membership.save({ session });

      payment.status = "paid";
      payment.reference = reference || payment.reference;
      payment.paidAt = now;
      payment.confirmedBy = confirmedBy;
      payment.gateway.paymentId =
        gatewayPaymentId || payment.gateway.paymentId;
      payment.gateway.signature =
        signature || payment.gateway.signature;

      payment.receiptNumber =
        payment.receiptNumber ||
        `LIB-RCP-${Date.now()}-${payment._id.toString().slice(-6).toUpperCase()}`;

      await payment.save({ session });

      result = payment;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = { confirmPayment };