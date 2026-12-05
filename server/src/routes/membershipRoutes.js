const express = require("express");
const router = express.Router();

const {
  createMembership,
  activateMembership,
  getMemberships,
  getMembershipById,
  getStudentMembershipHistory,
  deleteMembership,
} = require("../controllers/membershipController");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  createMembershipSchema,
  activateMembershipSchema,
} = require("../validators/membershipValidator");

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

router.use(protect, adminOnly);

router.post("/", validate(createMembershipSchema), createMembership);

router.get("/", getMemberships);

// Keep this route before /:id.
router.get(
  "/student/:studentId/history",
  getStudentMembershipHistory
);

router.post(
  "/:id/activate",
  validate(activateMembershipSchema),
  activateMembership
);

router.get("/:id", getMembershipById);

router.delete("/:id", deleteMembership);

module.exports = router;