const express = require("express");
const router = express.Router();

const {
  createManualPayment,
  createOnlineOrder,
  verifyOnlinePayment,
  getPayments,
  getPaymentById,
} = require("../controllers/paymentController");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  manualPaymentSchema,
  onlineOrderSchema,
  verifyPaymentSchema,
} = require("../validators/paymentValidator");
const validate = require("../middleware/validate");

// Payment routes. The Razorpay webhook is mounted in app.js
// before JSON parsing so the raw body stays available for signature checks.
router.use(protect);

router.post(
  "/manual",
  adminOnly,
  validate(manualPaymentSchema),
  createManualPayment
);

router.post(
  "/online/create-order",
  validate(onlineOrderSchema),
  createOnlineOrder
);

router.post(
  "/online/verify",
  validate(verifyPaymentSchema),
  verifyOnlinePayment
);

router.get("/", adminOnly, getPayments);
router.get("/:id", adminOnly, getPaymentById);

module.exports = router;