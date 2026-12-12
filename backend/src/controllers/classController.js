const mongoose = require("mongoose");
const GymClass = require("../models/GymClass");
const ClassBooking = require("../models/ClassBooking");
const { User } = require("../models/user");

// Admin sirf ye fields badal sakta hai (enrolledCount kabhi nahi)
const ALLOWED_FIELDS = ["name", "description", "trainer", "days", "startTime", "endTime", "capacity", "status"];
const TRAINER_FIELDS = "name email photo";

const pick = (body) =>
  Object.fromEntries(ALLOWED_FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

const isValidId = (id) => mongoose.isValidObjectId(id);

const isValidTrainer = async (id) =>
  isValidId(id) && !!(await User.exists({ _id: id, role: "trainer", isDeleted: { $ne: true } }));

function handleError(res, error) {
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(", ") });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ message: `Invalid value for ${error.path}` });
  }
  console.log("class error:", error.message);
  return res.status(500).json({ message: "Server error" });
}

/* ---------------- ADMIN: class management ---------------- */

// POST /api/classes
exports.createClass = async (req, res) => {
  try {
    const data = pick(req.body);
    if (!(await isValidTrainer(data.trainer))) {
      return res.status(400).json({ message: "Please select a valid trainer" });
    }

    const gymClass = await GymClass.create(data);
    await gymClass.populate("trainer", TRAINER_FIELDS);
    res.status(201).json({ success: true, data: gymClass });
  } catch (error) {
    handleError(res, error);
  }
};

// PUT /api/classes/:id
exports.updateClass = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(404).json({ message: "Class not found" });
    const gymClass = await GymClass.findById(req.params.id);
    if (!gymClass) return res.status(404).json({ message: "Class not found" });

    const updates = pick(req.body);

    if (updates.trainer && !(await isValidTrainer(updates.trainer))) {
      return res.status(400).json({ message: "Please select a valid trainer" });
    }
    if (updates.capacity !== undefined && Number(updates.capacity) < gymClass.enrolledCount) {
      return res.status(409).json({
        message: `${gymClass.enrolledCount} members are already enrolled. Capacity cannot be lower.`,
      });
    }

    gymClass.set(updates);
    await gymClass.save(); // yahan model ke rules check hote hain
    await gymClass.populate("trainer", TRAINER_FIELDS);
    res.json({ success: true, data: gymClass });
  } catch (error) {
    handleError(res, error);
  }
};

// DELETE /api/classes/:id
exports.deleteClass = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(404).json({ message: "Class not found" });
    const gymClass = await GymClass.findById(req.params.id);
    if (!gymClass) return res.status(404).json({ message: "Class not found" });

    if (await ClassBooking.exists({ gymClass: gymClass._id, status: "booked" })) {
      return res.status(409).json({
        message: "Members are enrolled in this class. Set it to Inactive instead of deleting.",
      });
    }

    await ClassBooking.deleteMany({ gymClass: gymClass._id }); // sirf cancelled records bachay hain
    await GymClass.deleteOne({ _id: gymClass._id });
    res.json({ success: true, message: "Class deleted" });
  } catch (error) {
    handleError(res, error);
  }
};

// GET /api/classes/:id/bookings  (kaun kaun enrolled hai)
exports.getClassBookings = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(404).json({ message: "Class not found" });

    const bookings = await ClassBooking.find({ gymClass: req.params.id, status: "booked" })
      .populate("member", "name email phone photo")
      .sort({ createdAt: 1 });

    res.json({ success: true, data: bookings });
  } catch (error) {
    handleError(res, error);
  }
};

/* ---------------- ALL LOGGED-IN USERS: view ---------------- */

// GET /api/classes  (admin ko sab, baqi ko sirf active)
exports.getClasses = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { status: "active" };
    const classes = await GymClass.find(filter)
      .populate("trainer", TRAINER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    // Member ko dikhao ke wo kin classes mein pehle se enrolled hai
    if (req.user.role === "member") {
      const mine = await ClassBooking.find({ member: req.user._id, status: "booked" })
        .select("gymClass")
        .lean();
      const enrolledIds = new Set(mine.map((b) => String(b.gymClass)));
      classes.forEach((c) => {
        c.isEnrolled = enrolledIds.has(String(c._id));
      });
    }

    res.json({ success: true, data: classes });
  } catch (error) {
    handleError(res, error);
  }
};

/* ---------------- MEMBER: enroll / cancel ---------------- */

// GET /api/classes/my
exports.getMyClasses = async (req, res) => {
  try {
    const bookings = await ClassBooking.find({ member: req.user._id, status: "booked" })
      .populate({ path: "gymClass", populate: { path: "trainer", select: TRAINER_FIELDS } })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (error) {
    handleError(res, error);
  }
};

// POST /api/classes/:id/enroll
exports.enrollInClass = async (req, res) => {
  try {
    const classId = req.params.id;
    if (!isValidId(classId)) return res.status(404).json({ message: "Class not found" });

    const existing = await ClassBooking.findOne({ gymClass: classId, member: req.user._id });
    if (existing && existing.status === "booked") {
      return res.status(409).json({ message: "You are already enrolled in this class" });
    }

    // Seat atomically reserve karo: sirf tab jab class active ho aur seat khali ho
    const reserved = await GymClass.findOneAndUpdate(
      { _id: classId, status: "active", $expr: { $lt: ["$enrolledCount", "$capacity"] } },
      { $inc: { enrolledCount: 1 } },
      { returnDocument: "after" }
    );

    if (!reserved) {
      const gymClass = await GymClass.findById(classId).select("status");
      if (!gymClass) return res.status(404).json({ message: "Class not found" });
      if (gymClass.status !== "active") {
        return res.status(400).json({ message: "This class is not available" });
      }
      return res.status(409).json({ message: "This class is full" });
    }

    try {
      let booking = existing;
      if (booking) {
        booking.status = "booked";
        booking.cancelledAt = null;
        await booking.save();
      } else {
        booking = await ClassBooking.create({ gymClass: classId, member: req.user._id });
      }
      res.status(201).json({ success: true, message: "Enrolled successfully", data: booking });
    } catch (error) {
      await GymClass.updateOne({ _id: classId }, { $inc: { enrolledCount: -1 } }); // seat wapas
      throw error;
    }
  } catch (error) {
    handleError(res, error);
  }
};

// DELETE /api/classes/:id/enroll
exports.cancelEnrollment = async (req, res) => {
  try {
    const classId = req.params.id;
    if (!isValidId(classId)) return res.status(404).json({ message: "Class not found" });

    const booking = await ClassBooking.findOneAndUpdate(
      { gymClass: classId, member: req.user._id, status: "booked" },
      { status: "cancelled", cancelledAt: new Date() },
      { returnDocument: "after" }
    );
    if (!booking) return res.status(404).json({ message: "You are not enrolled in this class" });

    await GymClass.updateOne({ _id: classId }, { $inc: { enrolledCount: -1 } });
    res.json({ success: true, message: "Enrollment cancelled" });
  } catch (error) {
    handleError(res, error);
  }
};
// GET /api/classes/trainers  (class form ki dropdown ke liye)
exports.getTrainers = async (req, res) => {
  try {
    const trainers = await User.find({
      role: "trainer",
      isDeleted: { $ne: true },
      status: { $nin: ["pending", "rejected"] },
    })
      .select("name email photo")
      .sort({ name: 1 });

    res.json({ success: true, data: trainers });
  } catch (error) {
    handleError(res, error);
  }
};