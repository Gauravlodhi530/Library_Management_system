const express = require("express");
const router = express.Router();
const {
  createStudent,
  registerStudent,
  getStudents,
  getStudentById,
  updateStudent,
  updateStudentStatus,
  loginStudent,
  logoutStudent,
  getOwnProfile,
  getOwnDashboard,
  updateOwnProfile,
  changeOwnPassword,
  archiveStudent,
} = require("../controllers/studentController");
const {
  protect,
  adminOnly,
  studentOnly,
} = require("../middleware/authMiddleware");
const {
  createStudentSchema,
  registerStudentSchema,
  updateStudentSchema,
  loginStudentSchema,
  updateOwnProfileSchema,
  changePasswordSchema,
} = require("../validators/studentValidator");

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

// Public student authentication routes
router.post("/login", validate(loginStudentSchema), loginStudent);
router.post("/register", validate(registerStudentSchema), registerStudent);

// Student self-service routes (must be declared before /:id)
router.post("/logout", protect, studentOnly, logoutStudent);
router.get("/me", protect, studentOnly, getOwnProfile);
router.get("/me/dashboard", protect, studentOnly, getOwnDashboard);
router.patch(
  "/me/profile",
  protect,
  studentOnly,
  validate(updateOwnProfileSchema),
  updateOwnProfile
);
router.patch(
  "/me/password",
  protect,
  studentOnly,
  validate(changePasswordSchema),
  changeOwnPassword
);

// Admin routes
router.post(
  "/",
  protect,
  adminOnly,
  validate(createStudentSchema),
  createStudent
);

router.get("/", protect, adminOnly, getStudents);

router.get("/:id", protect, adminOnly, getStudentById);

router.patch(
  "/:id",
  protect,
  adminOnly,
  validate(updateStudentSchema),
  updateStudent
);

router.patch("/:id/status", protect, adminOnly, updateStudentStatus);

router.delete("/:id", protect, adminOnly, archiveStudent);

module.exports = router;
