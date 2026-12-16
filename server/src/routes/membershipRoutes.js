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
const validate = require("../middleware/validate");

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