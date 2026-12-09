const express = require("express");
const router = express.Router();

const {
  createMembershipPlan,
  getMembershipPlans,
  updateMembershipPlan,
  deleteMembershipPlan,
  getMembershipPlanSubscribers,
} = require("../controllers/membershipPlan.controller.js");
const { protect, adminOnly } = require("../middlewares/authMiddleware");

router.get("/subscribers", protect, adminOnly, getMembershipPlanSubscribers);
router.get("/", getMembershipPlans);
router.post("/", createMembershipPlan);
router.put("/:id", updateMembershipPlan);
router.delete("/:id", deleteMembershipPlan);

module.exports = router;
