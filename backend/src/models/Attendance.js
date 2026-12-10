const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ["present", "late", "absent"],
      required: true,
      default: "present",
    },
    checkIn: { type: Date, default: null },
    checkOut: { type: Date, default: null },
  },
  { timestamps: true }
);

attendanceSchema.index({ memberId: 1, date: 1 }, { unique: true });

module.exports =
  mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
