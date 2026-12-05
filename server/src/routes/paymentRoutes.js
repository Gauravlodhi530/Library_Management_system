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

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.flatten().fieldErrors,
    });
  }

  req.body = result.data;
  next();
};

// Admin payment routes. The Razorpay webhook is mounted in app.js
// before JSON parsing so the raw body stays available for signature checks.
router.use(protect, adminOnly);

router.post(
  "/manual",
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

router.get("/", getPayments);
router.get("/:id", getPaymentById);

module.exports = router;