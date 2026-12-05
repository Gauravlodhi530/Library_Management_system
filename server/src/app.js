const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const studentRoutes = require("./routes/studentRoutes");
const planRoutes = require("./routes/planRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const adminRoutes = require("./routes/adminRoute");
const paymentRoutes = require("./routes/paymentRoutes");
const { razorpayWebhook } = require("./controllers/paymentController");
const { protect } = require("./middleware/authMiddleware");
const Admin = require("./models/Admin");
const Student = require("./models/Student");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

// Cookies must be parsed before any authenticated route, including payments.
app.use(cookieParser());

// Webhook needs the raw body for signature verification, so it is
// registered before the JSON parser consumes the request stream.
app.post(
  "/api/payments/webhook/razorpay",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Library Management API is running",
  });
});

//routes

app.get("/api/auth/session", protect, async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      const admin = await Admin.findById(req.user.id).select("-password -tokenVersion");
      if (!admin || !admin.isActive) {
        return res.status(401).json({ success: false, message: "Session expired" });
      }
      return res.json({ success: true, data: admin });
    }

    if (req.user.role === "student") {
      const student = await Student.findOne({
        _id: req.user.studentId,
        archivedAt: null,
        status: "active",
      }).select("-password -tokenVersion");
      if (!student) {
        return res.status(401).json({ success: false, message: "Session expired" });
      }
      return res.json({ success: true, data: student });
    }

    return res.status(401).json({ success: false, message: "Unauthorized" });
  } catch (error) {
    next(error);
  }
});

app.use("/api/admin", adminRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/payments", paymentRoutes);


app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with this unique value already exists",
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

module.exports = app;