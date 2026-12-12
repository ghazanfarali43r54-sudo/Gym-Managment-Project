const express = require("express");
const router = express.Router();

const {
  createClass,
  updateClass,
  deleteClass,
  getClasses,
  getMyClasses,
  getClassBookings,
  enrollInClass,
  cancelEnrollment,
   getTrainers,
} = require("../controllers/classController");
const { protect, adminOnly, memberOnly } = require("../middlewares/authMiddleware");

router.use(protect); // is file ke har route par login zaroori hai

router.get("/", getClasses);
router.get("/my", memberOnly, getMyClasses); // "/:id" se pehle rakhna zaroori hai

router.post("/", adminOnly, createClass);
router.put("/:id", adminOnly, updateClass);
router.delete("/:id", adminOnly, deleteClass);
router.get("/:id/bookings", adminOnly, getClassBookings);

router.post("/:id/enroll", memberOnly, enrollInClass);
router.delete("/:id/enroll", memberOnly, cancelEnrollment);
router.get("/trainers", adminOnly, getTrainers);

module.exports = router;