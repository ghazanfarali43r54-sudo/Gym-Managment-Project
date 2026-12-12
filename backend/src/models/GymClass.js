const mongoose = require("mongoose");

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/; // "06:30", "18:00"

const gymClassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, default: "", maxlength: 500 },

    trainer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    days: {
      type: [{ type: String, enum: DAYS }],
      validate: { validator: (v) => v.length > 0, message: "Select at least one day" },
    },
    startTime: { type: String, required: true, match: [TIME_24H, "Start time must be HH:mm"] },
    endTime: { type: String, required: true, match: [TIME_24H, "End time must be HH:mm"] },

    capacity: { type: Number, required: true, min: 1 },
    enrolledCount: { type: Number, default: 0, min: 0 },

    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

gymClassSchema.pre("validate", async function () {
  if (this.startTime && this.endTime && this.startTime >= this.endTime) {
    this.invalidate("endTime", "End time must be after start time");
  }
});

module.exports = mongoose.models.GymClass || mongoose.model("GymClass", gymClassSchema);
module.exports.DAYS = DAYS;