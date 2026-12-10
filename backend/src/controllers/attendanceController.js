const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Member = require("../models/Member");
const { User } = require("../models/user");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["present", "late", "absent"];

function getDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : null;
}

exports.listAttendance = async (req, res) => {
  try {
    const date = getDate(req.query.date);
    if (!date) return res.status(400).json({ message: "Provide a valid date." });

    const members = await User.find({
      role: "member",
      status: "active",
      isDeleted: { $ne: true },
    })
      .select("name email phone photo")
      .sort({ name: 1 })
      .lean();

    if (!members.length) return res.json({ data: [] });

    const ids = members.map((member) => member._id);
    const [records, profiles] = await Promise.all([
      Attendance.find({ date, memberId: { $in: ids } }).lean(),
      Member.find({ memberId: { $in: ids }, isDeleted: { $ne: true } })
        .populate("assignedTrainer", "name")
        .select("memberId assignedTrainer")
        .lean(),
    ]);

    const attendanceByMember = new Map(
      records.map((record) => [String(record.memberId), record])
    );
    const trainerByMember = new Map(
      profiles.map((profile) => [
        String(profile.memberId),
        profile.assignedTrainer?.name || "Unassigned",
      ])
    );

    return res.json({
      data: members.map((member) => {
        const record = attendanceByMember.get(String(member._id));
        return {
          id: String(member._id),
          name: member.name,
          email: member.email,
          photo: member.photo || "",
          trainer: trainerByMember.get(String(member._id)) || "Unassigned",
          status: record?.status || "absent",
          checkIn: record?.checkIn || null,
          checkOut: record?.checkOut || null,
        };
      }),
    });
  } catch (error) {
    console.error("Attendance list error:", error);
    return res.status(500).json({ message: "Unable to load attendance." });
  }
};

exports.updateAttendance = async (req, res) => {
  try {
    const { memberId } = req.params;
    const date = getDate(req.body?.date);
    const { status, action } = req.body || {};

    if (!mongoose.isValidObjectId(memberId) || !date) {
      return res.status(400).json({ message: "Member and date are required." });
    }

    const member = await User.findOne({
      _id: memberId,
      role: "member",
      status: "active",
      isDeleted: { $ne: true },
    }).select("_id");
    if (!member) return res.status(404).json({ message: "Active member not found." });

    const current = await Attendance.findOne({ memberId, date });

    if (action === "check-out") {
      if (!current || !current.checkIn || current.status === "absent") {
        return res.status(409).json({ message: "Mark this member present before checking out." });
      }
      current.checkOut = new Date();
      await current.save();
      return res.json({ data: current });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Choose present, late, or absent." });
    }

    const record = current || new Attendance({ memberId, date });
    record.status = status;
    if (status === "absent") {
      record.checkIn = null;
      record.checkOut = null;
    } else {
      record.checkIn = current?.checkIn || new Date();
      if (status === "late" && !current?.checkIn) record.checkIn = new Date();
      if (current?.status === "absent") record.checkOut = null;
    }
    await record.save();

    return res.json({ data: record });
  } catch (error) {
    console.error("Attendance update error:", error);
    return res.status(500).json({ message: "Unable to update attendance." });
  }
};
