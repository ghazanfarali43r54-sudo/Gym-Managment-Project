const mongoose = require("mongoose");

const classBookingSchema = new mongoose.Schema(
  {
    gymClass: { type: mongoose.Schema.Types.ObjectId, ref: "GymClass", required: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["booked", "cancelled"], default: "booked" },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Ek member ek class mein sirf ek booking record rakh sakta hai
classBookingSchema.index({ gymClass: 1, member: 1 }, { unique: true });

module.exports =
  mongoose.models.ClassBooking || mongoose.model("ClassBooking", classBookingSchema);