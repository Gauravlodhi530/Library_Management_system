const crypto = require("crypto");

const Payment = require("../models/Payment");
const Membership = require("../models/Membership");
const razorpay = require("../services/razorpayService");
const { confirmPayment } = require("../services/paymentService");
const getPagination = require("../utils/pagination");

// Admin records and confirms cash/manual UPI payment.
const createManualPayment = async (req, res, next) => {
  try {
    const { membershipId, method, reference } = req.body;

    const membership = await Membership.findById(membershipId);

    if (!membership || membership.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "A pending membership is required",
      });
    }

    const existing = await Payment.findOne({
      membership: membership._id,
      status: "paid",
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "This membership has already been paid",
      });
    }

    const payment = await Payment.create({
      student: membership.student,
      membership: membership._id,
      amountPaise: membership.amountPaise,
      method,
      status: "pending",
      reference: reference || null,
    });

    const confirmedPayment = await confirmPayment({
      paymentId: payment._id,
      reference,
      confirmedBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Manual payment recorded and membership activated",
      data: confirmedPayment,
    });
  } catch (error) {
    next(error);
  }
};

// Create a Razorpay order for a pending membership.
const createOnlineOrder = async (req, res, next) => {
  try {
    const { membershipId } = req.body;

    const membership = await Membership.findById(membershipId);

    if (!membership || membership.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Membership is required",
      });
    }

    if (
      req.user.role === "student" &&
      membership.student.toString() !== req.user.studentId
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only pay for your own membership",
      });
    }

    const existing = await Payment.findOne({
      membership: membership._id,
      method: "online",
      status: "pending",
    });

    if (existing && existing.gateway?.orderId) {
      let retryCount = existing.retryCount || 0;

      if (req.user.role === "student" && retryCount >= 3) {
        return res.status(400).json({
          success: false,
          message:
            "Maximum 3 payment attempts reached. Please contact the library administrator.",
        });
      }

      if (req.user.role === "student") {
        retryCount += 1;
        existing.retryCount = retryCount;
        await existing.save();
      }

      return res.status(200).json({
        success: true,
        message: "Resuming pending payment order",
        data: {
          paymentId: existing._id,
          orderId: existing.gateway.orderId,
          amount: existing.amountPaise,
          currency: existing.currency || "INR",
          keyId: process.env.RAZORPAY_KEY_ID,
          retryCount,
        },
      });
    }

    const order = await razorpay.orders.create({
      amount: membership.amountPaise,
      currency: "INR",
      receipt: `membership_${membership._id}`,
      notes: {
        membershipId: membership._id.toString(),
        studentId: membership.student.toString(),
      },
    });

    const payment = await Payment.create({
      student: membership.student,
      membership: membership._id,
      amountPaise: membership.amountPaise,
      method: "online",
      status: "pending",
      gateway: {
        orderId: order.id,
      },
    });

    res.status(201).json({
      success: true,
      message: "Payment order created",
      data: {
        paymentId: payment._id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Verify the payment signature and confirm the payment.
const verifyOnlinePayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const payment = await Payment.findOne({
      "gateway.orderId": razorpay_order_id,
      method: "online",
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found",
      });
    }

    if (
      req.user.role === "student" &&
      payment.student.toString() !== req.user.studentId
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only verify your own payment",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const received = Buffer.from(razorpay_signature || "");
    const expected = Buffer.from(expectedSignature);

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Confirm the actual gateway status instead of trusting the browser.
    const gatewayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      gatewayPayment.order_id !== razorpay_order_id ||
      gatewayPayment.status !== "captured" ||
      gatewayPayment.amount !== payment.amountPaise ||
      gatewayPayment.currency !== payment.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment is not captured or payment details do not match",
      });
    }

    const confirmedPayment = await confirmPayment({
      paymentId: payment._id,
      gatewayPaymentId: razorpay_payment_id,
      signature: razorpay_signature,
      reference: razorpay_payment_id,
    });

    res.json({
      success: true,
      message: "Online payment verified successfully",
      data: confirmedPayment,
    });
  } catch (error) {
    next(error);
  }
};

// Payment history.
const getPayments = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.studentId) {
      filter.student = req.query.studentId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const pagination = getPagination(req.query);

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate("student", "studentId fullName phone")
        .populate("membership", "status startDate expiresAt")
        .populate("confirmedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),

      Payment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: payments,
      pagination: {
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Individual payment details.
const getPaymentById = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("student", "studentId fullName phone email")
      .populate("membership")
      .populate("confirmedBy", "name email");

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    res.json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
};

// Razorpay webhook signature validation.
const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(req.body)
      .digest("hex");

    const received = Buffer.from(signature || "");
    const expected = Buffer.from(expectedSignature);

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).send("Invalid webhook signature");
    }

    const event = JSON.parse(req.body.toString("utf8"));

    if (event.event === "payment.captured") {
      const gatewayPayment = event.payload.payment.entity;

      const payment = await Payment.findOne({
        "gateway.orderId": gatewayPayment.order_id,
        method: "online",
      });

      if (payment) {
        if (
          gatewayPayment.amount !== payment.amountPaise ||
          gatewayPayment.currency !== payment.currency
        ) {
          return res.status(400).send("Payment details mismatch");
        }

        await confirmPayment({
          paymentId: payment._id,
          gatewayPaymentId: gatewayPayment.id,
          reference: gatewayPayment.id,
        });
      }
    }

    if (event.event === "payment.failed") {
      const gatewayPayment = event.payload.payment.entity;

      await Payment.updateOne(
        {
          "gateway.orderId": gatewayPayment.order_id,
          status: "pending",
        },
        {
          $set: { status: "failed" },
        }
      );
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error.message);
    res.status(500).send("Webhook processing failed");
  }
};

module.exports = {
  createManualPayment,
  createOnlineOrder,
  verifyOnlinePayment,
  getPayments,
  getPaymentById,
  razorpayWebhook,
};