const express = require("express");
const router = express.Router();
const { setupAdmin, loginAdmin, getAdminProfile, logoutAdmin } = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { setupAdminSchema, loginAdminSchema } = require("../validators/adminValidator");
const validate = require("../middleware/validate");
const rateLimiters = require("../middleware/rateLimiters");

// Initial admin setup — only works before the first admin exists.
router.post(
  "/setup",
  rateLimiters.adminSetup,
  validate(setupAdminSchema),
  setupAdmin
);

// Admin login.
router.post(
  "/login",
  rateLimiters.adminLogin,
  validate(loginAdminSchema),
  loginAdmin
);

// Protected admin routes.
router.get("/me", protect, adminOnly, getAdminProfile);

router.post("/logout", protect, adminOnly, logoutAdmin);

module.exports = router;
