const { User } = require("../models/user");
const Member = require("../models/Member");
const TrainerData = require("../models/Trainer");
const MembershipPlan = require("../models/membershipPlans");
const BodyMeasurement = require("../models/BodyMeasurement");
const FitnessAssessment = require("../models/FitnessAssessment");
const { REQUEST_ROLES } = require("../utils/roles");
const { validateAdminMember } = require("../utils/validateAdminMember");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");

// Convert JSON strings received through FormData into JavaScript values.
const parseAdminMemberBody = (body = {}) => {
  const parsed = { ...body };

  for (const key of ["address", "emergencyContact", "membershipPlanIds"]) {
    if (typeof parsed[key] === "string") {
      try {
        parsed[key] = JSON.parse(parsed[key]);
      } catch {
        return { data: null, error: key };
      }
    }
  }

  return { data: parsed, error: null };
};

const OBJECT_ID = /^[a-f\d]{24}$/i;
const STATUSES = ["pending", "active", "rejected"];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const roleFilter = (role) =>
  REQUEST_ROLES.includes(role) ? role : { $in: REQUEST_ROLES };

const findMember = (id) =>
  OBJECT_ID.test(String(id))
    ? User.findOne({
        _id: id,
        role: { $in: REQUEST_ROLES },
        isDeleted: { $ne: true },
      })
    : null;

// Convert User + profile into the object expected by the frontend.

function toRequest(user, profile = {}) {
  if (!user) return null;

  return {
    id: user._id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: user.phone,
    photo: user.photo || "",
    status: user.status,
    message: profile.message || "",
    reviewedAt: user.status === "pending" ? null : user.updatedAt,
    rejectReason: profile.rejectReason || "",
    gender: user.gender || "",
    dateOfBirth: user.dateOfBirth || null,
    address: profile.address || { street: "", city: "", country: "" },
    emergencyContact: profile.emergencyContact || {
      name: "",
      relationship: "",
      phone: "",
    },

    assignedTrainer: profile.assignedTrainer || null,
    membershipPlans: profile.membershipPlans || [],
    measurementCount: profile.measurementCount ?? 0,

    specialization: profile.specialization || "",
    experience: profile.experience ?? 0,
    bio: profile.bio || "",
    memberLimit: profile.memberLimit ?? null,

    createdAt: user.createdAt,
  };
}

// POST /api/admin/requests
// Create a member directly from admin panel.
exports.createMember = async (req, res) => {
  let createdUser = null;
  let uploadedPhoto = null;

  try {
    const { data, error } = parseAdminMemberBody(req.body || {});

    if (error) {
      return res.status(422).json({
        message: "Validation failed",
        errors: { [error]: `Invalid ${error} data.` },
      });
    }

    const {
      name,
      email,
      phone,
      password,
      status,
      assignedTrainerId,
      address,
      emergencyContact,
      dateOfBirth,
      gender,
      membershipPlanIds = [],
    } = data;

    const validationErrors = validateAdminMember(data);
    if (Object.keys(validationErrors).length) {
      return res
        .status(422)
        .json({ message: "Validation failed", errors: validationErrors });
    }

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPhone = typeof phone === "string" ? phone.trim() : "";

    const memberStatus =
      status === undefined ? "active" : String(status).toLowerCase();
    const activePlans = membershipPlanIds.length
      ? await MembershipPlan.find({
          _id: { $in: membershipPlanIds },
          status: "active",
        })
          .select("_id")
          .lean()
      : [];
    if (activePlans.length !== membershipPlanIds.length) {
      return res.status(422).json({
        message: "Validation failed",
        errors: {
          membershipPlanIds:
            "One or more selected membership plans are unavailable.",
        },
      });
    }

    const [existing, trainer] = await Promise.all([
      User.findOne({ email: cleanEmail }),

      assignedTrainerId
        ? User.findOne({
            _id: assignedTrainerId,
            role: "trainer",
            status: "active",
          })
        : null,
    ]);

    if (assignedTrainerId && !trainer) {
      return res.status(422).json({
        message: "Validation failed",
        errors: { assignedTrainerId: "Selected trainer is not available." },
      });
    }

    if (existing) {
      return res.status(409).json({
        message: "Validation failed",
        errors: { email: "This email is already in use." },
      });
    }

    if (trainer) {
      const [assignedCount, trainerData] = await Promise.all([
        Member.countDocuments({ assignedTrainer: trainer._id }),
        TrainerData.findOne({ trainerId: trainer._id }).lean(),
      ]);

      const memberLimit = Number(trainerData?.memberLimit ?? 20);

      if (assignedCount >= memberLimit) {
        return res.status(422).json({
          message: "Validation failed",
          errors: {
            assignedTrainerId: `Selected trainer has reached the ${memberLimit}-member limit.`,
          },
        });
      }
    }

    // Upload the selected profile photo to Cloudinary.
    if (req.file) {
      uploadedPhoto = await uploadToCloudinary(req.file.buffer);
    }
    // Create authentication record.
    createdUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
      role: "member",
      status: memberStatus,
      ...(gender && { gender }),
      ...(dateOfBirth && { dateOfBirth }),
      ...(uploadedPhoto && {
        photo: uploadedPhoto.url,
        photoPublicId: uploadedPhoto.publicId,
      }),
    });
    // Create member profile separately.
    const memberProfile = await Member.create({
      memberId: createdUser._id,

      assignedTrainer: trainer?._id || null,
      membershipPlans: membershipPlanIds,
      emergencyContact: emergencyContact,
      address: address,
    });

    return res.status(201).json({
      message: "Member created",
      request: toRequest(createdUser, memberProfile),
    });
  } catch (err) {
    // Avoid leaving a User without a MemberData profile.
    if (createdUser?._id) {
      await User.deleteOne({ _id: createdUser._id }).catch(() => {});
    }

    // Delete uploaded photo if member creation fails.
    if (uploadedPhoto?.publicId) {
      await deleteFromCloudinary(uploadedPhoto.publicId).catch(() => {});
    }

    if (err.code === 11000) {
      return res.status(409).json({
        message: "Validation failed",
        errors: { email: "This email is already in use." },
      });
    }

    if (err.name === "ValidationError") {
      const errors = Object.fromEntries(
        Object.entries(err.errors).map(([field, error]) => [
          field,
          error.message,
        ])
      );
      return res.status(422).json({ message: "Validation failed", errors });
    }

    if (err.name === "CastError") {
      return res.status(422).json({
        message: "Validation failed",
        errors: { [err.path]: `Invalid value for ${err.path}.` },
      });
    }

    console.log("Create member error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/requests
exports.listRequests = async (req, res) => {
  try {
    const wanted = req.query.status || "pending";

    if (wanted !== "all" && !STATUSES.includes(wanted)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const filter = {
      role: roleFilter(req.query.role),
      isDeleted: { $ne: true },
    };

    if (wanted !== "all") {
      filter.status = wanted;
    }

    const q =
      typeof req.query.q === "string" ? req.query.q.trim().slice(0, 50) : "";

    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");

      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    );

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort(wanted === "pending" ? "createdAt" : "-updatedAt")
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    const memberIds = users
      .filter((u) => u.role === "member")
      .map((u) => u._id);

    const trainerIds = users
      .filter((u) => u.role === "trainer")
      .map((u) => u._id);

    // Fetch member profiles.
    const [memberProfiles, measurementCounts] = await Promise.all([
      Member.find({ memberId: { $in: memberIds } })
        //!when i want to add brainhes then i just uncument this & update admintrainerdashboard function..below:
        .populate("assignedTrainer", "name email phone photo")
        .populate("membershipPlans", "name price status")
        .lean(),
      BodyMeasurement.aggregate([
        { $match: { memberId: { $in: memberIds } } },
        { $group: { _id: "$memberId", count: { $sum: 1 } } },
      ]),
    ]);

    const measurementCountMap = new Map(
      measurementCounts.map((item) => [String(item._id), item.count])
    );

    // Fetch trainer profiles.
    const trainerProfiles = await TrainerData.find({
      trainerId: { $in: trainerIds },
    }).lean();

    const memberMap = new Map(
      memberProfiles.map((profile) => [String(profile.memberId), profile])
    );

    const trainerMap = new Map(
      trainerProfiles.map((profile) => [String(profile.trainerId), profile])
    );

    const requests = users.map((user) => {
      const profile =
        user.role === "member"
          ? memberMap.get(String(user._id))
          : trainerMap.get(String(user._id));

      return toRequest(user, {
        ...(profile || {}),
        measurementCount: measurementCountMap.get(String(user._id)) || 0,
      });
    });

    return res.json({
      requests,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.log("List requests error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/requests/counts
exports.getCounts = async (req, res) => {
  try {
    const role = roleFilter(req.query.role);

    const [pending, active, rejected] = await Promise.all([
      User.countDocuments({
        role,
        status: "pending",
        isDeleted: { $ne: true },
      }),

      User.countDocuments({
        role,
        status: "active",
        isDeleted: { $ne: true },
      }),

      User.countDocuments({
        role,
        status: "rejected",
        isDeleted: { $ne: true },
      }),
    ]);

    return res.json({ pending, active, rejected });
  } catch (err) {
    console.log("Counts error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/requests/:id/accept
exports.acceptRequest = async (req, res) => {
  try {
    const user = await findMember(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (user.status === "active") {
      return res.status(409).json({
        message: "This request is already accepted",
      });
    }

    const ProfileModel = user.role === "member" ? Member : TrainerData;

    const profileField = user.role === "member" ? "memberId" : "trainerId";

    const profile = await ProfileModel.findOne({
      [profileField]: user._id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "User profile not found",
      });
    }

    profile.rejectReason = "";

    user.status = "active";

    await Promise.all([profile.save(), user.save()]);

    return res.json({
      message: "Request accepted",
      request: {
        id: user._id,
        status: user.status,
      },
    });
  } catch (err) {
    console.log("Accept error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/requests/:id/reject
exports.rejectRequest = async (req, res) => {
  try {
    const user = await findMember(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (user.status !== "pending") {
      return res.status(409).json({
        message: "Only pending requests can be rejected",
      });
    }

    const reason =
      typeof req.body?.reason === "string"
        ? req.body.reason.trim().slice(0, 200)
        : "";

    const ProfileModel = user.role === "member" ? Member : TrainerData;

    const profileField = user.role === "member" ? "memberId" : "trainerId";

    const profile = await ProfileModel.findOne({
      [profileField]: user._id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "User profile not found",
      });
    }

    profile.rejectReason = reason;

    user.status = "rejected";

    await Promise.all([profile.save(), user.save()]);

    return res.json({
      message: "Request rejected",
      request: {
        id: user._id,
        status: user.status,
      },
    });
  } catch (err) {
    console.log("Reject error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/requests/:id
exports.updateRequest = async (req, res) => {
  let uploadedPhoto = null;
  let databaseUpdated = false;

  try {
    if (!OBJECT_ID.test(String(req.params.id))) {
      return res.status(404).json({ message: "Member not found" });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: "member",
      isDeleted: { $ne: true },
    });
    if (!user) {
      return res.status(404).json({ message: "Member not found" });
    }

    const profile = await Member.findOne({
      memberId: user._id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "Member profile not found",
      });
    }

    const { data, error } = parseAdminMemberBody(req.body || {});

    if (error) {
      return res.status(422).json({
        message: "Validation failed",
        errors: { [error]: `Invalid ${error} data.` },
      });
    }

    const {
      name,
      email,
      phone,
      password,
      status,
      assignedTrainerId,
      dateOfBirth,
      gender,
      address,
      emergencyContact,
      membershipPlanIds,
    } = data;
    const validationErrors = validateAdminMember(data, { partial: true });
    if (Object.keys(validationErrors).length) {
      return res
        .status(422)
        .json({ message: "Validation failed", errors: validationErrors });
    }

    // Update User fields.
    if (name !== undefined) {
      const cleanName = String(name).trim();
      user.name = cleanName;
    }

    if (email !== undefined) {
      const cleanEmail = String(email).trim().toLowerCase();
      user.email = cleanEmail;
    }

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      user.phone = cleanPhone;
    }
    if (password !== undefined && password !== "") {
      user.password = password;
    }
    // Keep the old Cloudinary ID so we can delete it after a successful update.
    const oldPhotoPublicId = user.photoPublicId;

    // Upload a new photo if one was selected.
    if (req.file) {
      uploadedPhoto = await uploadToCloudinary(req.file.buffer);

      user.photo = uploadedPhoto.url;
      user.photoPublicId = uploadedPhoto.publicId;
    }

    // Remove the existing photo if removal was requested.
    else if (req.body.removePhoto === "true") {
      user.photo = "";
      user.photoPublicId = "";
    }
    if (membershipPlanIds !== undefined) {
      const existingPlanIds = new Set(
        (profile.membershipPlans || []).map(String)
      );
      const eligiblePlans = membershipPlanIds.length
        ? await MembershipPlan.find({
            _id: { $in: membershipPlanIds },
            $or: [{ status: "active" }, { _id: { $in: [...existingPlanIds] } }],
          })
            .select("_id")
            .lean()
        : [];
      if (eligiblePlans.length !== membershipPlanIds.length) {
        return res.status(422).json({
          message: "Validation failed",
          errors: {
            membershipPlanIds:
              "One or more selected membership plans are unavailable.",
          },
        });
      }
      profile.membershipPlans = membershipPlanIds;
    }
    //!validation
    // The member edit form may submit an empty value when gender is not selected.
    // Do not write that value: `gender` only accepts the declared enum values.
    if (gender !== undefined && String(gender).trim() !== "") {
      user.gender = String(gender).toLowerCase();
    }
    if (dateOfBirth !== undefined) {
      const parsedDate = dateOfBirth ? new Date(dateOfBirth) : null;
      user.dateOfBirth = parsedDate;
    }
    //!validation
    // if(emergencyContact){
    //   user.emergencyContact=emergencyContact;
    // }
    // if(address){
    //   user.address=address;
    // }

    // Update trainer assignment in MemberData.
    if (assignedTrainerId !== undefined) {
      const isCurrentAssignment =
        assignedTrainerId &&
        String(profile.assignedTrainer || "") === String(assignedTrainerId);

      const trainer = assignedTrainerId
        ? await User.findOne({
            _id: assignedTrainerId,
            role: "trainer",
            ...(isCurrentAssignment ? {} : { status: "active" }),
          })
        : null;

      if (assignedTrainerId && !trainer) {
        return res.status(422).json({
          message: "Validation failed",
          errors: { assignedTrainerId: "Selected trainer is not available." },
        });
      }

      if (
        trainer &&
        String(profile.assignedTrainer || "") !== String(trainer._id)
      ) {
        const [assignedCount, trainerData] = await Promise.all([
          Member.countDocuments({
            assignedTrainer: trainer._id,
          }),
          TrainerData.findOne({
            trainerId: trainer._id,
          }).lean(),
        ]);

        const memberLimit = Number(trainerData?.memberLimit ?? 20);

        if (assignedCount >= memberLimit) {
          return res.status(422).json({
            message: "Validation failed",
            errors: {
              assignedTrainerId: `Selected trainer has reached the ${memberLimit}-member limit.`,
            },
          });
        }
      }

      profile.assignedTrainer = trainer?._id || null;
    }

    // Status belongs to User, not MemberData.
    if (status !== undefined) {
      const newStatus = String(status).toLowerCase();
      user.status = newStatus;
    }

    await Promise.all([user.save(), profile.save()]);
    databaseUpdated = true;

    //update member data
    await Member.findOneAndUpdate(
      {
        memberId: user._id,
      },
      {
        ...(address && { address }),
        ...(emergencyContact && { emergencyContact }),
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    const updatedProfile = await Member.findOne({
      memberId: user._id,
    })
      .populate("assignedTrainer", "name email phone photo")
      .populate("membershipPlans", "name price status")
      .lean();

    // Delete the old photo after the database update succeeds.
    if (oldPhotoPublicId && oldPhotoPublicId !== user.photoPublicId) {
      await deleteFromCloudinary(oldPhotoPublicId).catch(() => {});
    }

    return res.json({
      message: "Member updated",
      request: toRequest(user, updatedProfile || {}),
    });
  } catch (err) {
    // Remove the new photo if the database update did not succeed.
    if (!databaseUpdated && uploadedPhoto?.publicId) {
      await deleteFromCloudinary(uploadedPhoto.publicId).catch(() => {});
    }

    console.log("Update request error:", err.message);

    if (err.name === "ValidationError") {
      const errors = Object.fromEntries(
        Object.entries(err.errors).map(([field, error]) => [
          field,
          error.message,
        ])
      );
      return res.status(422).json({ message: "Validation failed", errors });
    }

    if (err.name === "CastError") {
      return res.status(422).json({
        message: "Validation failed",
        errors: { [err.path]: `Invalid value for ${err.path}.` },
      });
    }

    if (err.code === 11000) {
      return res.status(409).json({
        message: "Validation failed",
        errors: { email: "A member with this email already exists." },
      });
    }

    return res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/admin/requests/:id
exports.deleteRequest = async (req, res) => {
  try {
    if (!OBJECT_ID.test(String(req.params.id))) {
      return res.status(404).json({ message: "Member not found" });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: { $in: REQUEST_ROLES },
      isDeleted: { $ne: true },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "trainer") {
      const assignedMemberCount = await Member.countDocuments({
        assignedTrainer: user._id,
      });
      if (assignedMemberCount > 0) {
        return res.status(409).json({
          message: `This trainer has ${assignedMemberCount} assigned member(s). Reassign them before deleting this trainer.`,
        });
      }
      await TrainerData.deleteMany({ trainerId: user._id });
    } else {
      // Remove records owned by this member before removing the account.
      await Promise.all([
        Member.deleteMany({ memberId: user._id }),
        BodyMeasurement.deleteMany({ memberId: user._id }),
        FitnessAssessment.deleteMany({ memberId: user._id }),
      ]);
    }

    await User.deleteOne({ _id: user._id, role: user.role });

    return res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.log("Delete request error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
};
