const express = require("express");
const { protect, adminOnly } = require("../middlewares/authMiddleware");
const { listAttendance, updateAttendance } = require("../controllers/attendanceController");

const router = express.Router();
router.use(protect, adminOnly);
router.get("/", listAttendance);
router.patch("/:memberId", updateAttendance);

module.exports = router;
