const express = require("express");
const router = express.Router();
const { setupAdmin, loginAdmin, getAdminProfile, logoutAdmin,} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { setupAdminSchema,loginAdminSchema } = require("../validators/adminValidator");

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

// Initial admin setup — only works before the first admin exists.
router.post("/setup", validate(setupAdminSchema), setupAdmin);

// Admin login.
router.post("/login", validate(loginAdminSchema), loginAdmin);

// Protected admin routes.
router.get("/me", protect, adminOnly, getAdminProfile);

router.post("/logout", protect, adminOnly, logoutAdmin);

module.exports = router;
