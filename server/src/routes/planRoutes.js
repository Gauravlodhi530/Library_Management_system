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

router.post("/", validate(createPlanSchema), createPlan);
router.get("/", getPlans);
router.get("/:id", getPlanById);
router.patch("/:id", validate(updatePlanSchema), updatePlan);
router.patch("/:id/status", validate(planStatusSchema), updatePlanStatus);

module.exports = router;