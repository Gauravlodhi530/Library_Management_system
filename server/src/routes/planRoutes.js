const express = require("express");
const router = express.Router();

const {
  createPlan,
  getPlans,
  getPlanById,
  updatePlan,
  updatePlanStatus,
} = require("../controllers/planController");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  createPlanSchema,
  updatePlanSchema,
  planStatusSchema,
} = require("../validators/planValidator");
const validate = require("../middleware/validate");

router.use(protect, adminOnly);

router.post("/", validate(createPlanSchema), createPlan);
router.get("/", getPlans);
router.get("/:id", getPlanById);
router.patch("/:id", validate(updatePlanSchema), updatePlan);
router.patch("/:id/status", validate(planStatusSchema), updatePlanStatus);

module.exports = router;