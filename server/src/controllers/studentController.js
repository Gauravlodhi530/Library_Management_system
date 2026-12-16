const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Membership = require("../models/Membership");
const Payment = require("../models/Payment");
const getPagination = require("../utils/pagination");
const {
  signAuthToken,
  setTokenCookie,
  clearTokenCookie,
} = require("../utils/authToken");

const sanitizeStudent = (doc) => {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  delete obj.password;
  delete obj.tokenVersion;
  return obj;
};

const generateStudentToken = (student) =>
  signAuthToken({
    id: student._id.toString(),
    studentId: student._id.toString(),
    role: "student",
    tokenVersion: student.tokenVersion,
  });

const ensureUniqueEmail = async (email, excludeId = null) => {
  if (!email) return;
  const filter = { email };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Student.findOne(filter).select("_id");
  if (existing) {
    const err = new Error("A student with this email already exists");
    err.status = 409;
    throw err;
  }
};

const createStudent = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    const normalizedEmail = payload.email ? payload.email.trim().toLowerCase() : null;
    payload.email = normalizedEmail;

    if (payload.dateOfBirth === "") {
      payload.dateOfBirth = null;
    }

    if (payload.password && !normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email is required when setting a student login password",
      });
    }

    await ensureUniqueEmail(normalizedEmail);

    if (payload.password) {
      payload.password = await bcrypt.hash(payload.password, 12);
    } else {
      delete payload.password;
    }

    const student = await Student.create({
      ...payload,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: sanitizeStudent(student),
    });
  } catch (error) {
    next(error);
  }
};

const getStudents = async (req, res, next) => {
  try {
    const {
      search = "",
      status,
      page = 1,
      limit = 10,
    } = req.query;

    if (typeof search !== "string" || search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search must be a string of at most 100 characters",
      });
    }

    const filter = { archivedAt: null };

    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    if (search.trim()) {
      const searchTerm = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { fullName: { $regex: searchTerm, $options: "i" } },
        { studentId: { $regex: searchTerm, $options: "i" } },
        { phone: { $regex: searchTerm, $options: "i" } },
        { email: { $regex: searchTerm, $options: "i" } },
      ];
    }

    const pagination = getPagination({ page, limit });

    const [students, total] = await Promise.all([
      Student.find(filter)
        .select("-password -tokenVersion")
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),

      Student.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: students,
      pagination: {
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      _id: req.params.id,
      archivedAt: null,
    }).select("-password -tokenVersion");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const existing = await Student.findOne({
      _id: req.params.id,
      archivedAt: null,
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const updates = { ...req.body };

    if (updates.email !== undefined) {
      updates.email = updates.email ? updates.email.trim().toLowerCase() : null;
      await ensureUniqueEmail(updates.email, existing._id);
    }

    if (updates.dateOfBirth === "") {
      updates.dateOfBirth = null;
    }

    const nextEmail = updates.email !== undefined ? updates.email : existing.email;

    if (updates.password) {
      if (!nextEmail) {
        return res.status(400).json({
          success: false,
          message: "Email is required when setting a student login password",
        });
      }
      updates.password = await bcrypt.hash(updates.password, 12);
    } else {
      delete updates.password;
    }

    const updateQuery = updates.password
      ? { $set: updates, $inc: { tokenVersion: 1 } }
      : { $set: updates };

    const student = await Student.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      updateQuery,
      { new: true, runValidators: true }
    ).select("-password -tokenVersion");

    res.json({
      success: true,
      message: "Student updated successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

const updateStudentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active or inactive",
      });
    }

    const updateOp =
      status === "inactive"
        ? { $set: { status }, $inc: { tokenVersion: 1 } }
        : { $set: { status } };

    const student = await Student.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      updateOp,
      { new: true, runValidators: true }
    ).select("-password -tokenVersion");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.json({
      success: true,
      message: `Student marked ${status}`,
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// Student login with registered email & password.
const loginStudent = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const student = await Student.findOne({
      email: email.toLowerCase(),
      archivedAt: null,
    }).select("+password");

    if (!student || !student.password) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (student.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Please contact the library administrator.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, student.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateStudentToken(student);
    setTokenCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: sanitizeStudent(student),
    });
  } catch (error) {
    next(error);
  }
};

const logoutStudent = async (req, res, next) => {
  try {
    await Student.findByIdAndUpdate(req.user.studentId, {
      $inc: { tokenVersion: 1 },
    });
    clearTokenCookie(res);

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

const getOwnProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      _id: req.user.studentId,
      archivedAt: null,
    }).select("-password -tokenVersion");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    res.json({
      success: true,
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// Return student's own profile, memberships, and payment history.
const getOwnDashboard = async (req, res, next) => {
  try {
    const [student, memberships, payments] = await Promise.all([
      Student.findOne({
        _id: req.user.studentId,
        archivedAt: null,
      }).select("-password -tokenVersion"),

      Membership.find({ student: req.user.studentId })
        .populate("plan", "name")
        .sort({ createdAt: -1 }),

      Payment.find({ student: req.user.studentId })
        .populate("membership", "status startDate expiresAt planSnapshot")
        .sort({ createdAt: -1 }),
    ]);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    res.json({
      success: true,
      data: {
        student,
        memberships,
        payments,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Students can update only their own permitted profile fields.
const updateOwnProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "fullName",
      "email",
      "phone",
      "dateOfBirth",
      "gender",
      "address",
      "guardian",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.email !== undefined) {
      updates.email = updates.email.trim().toLowerCase();
      await ensureUniqueEmail(updates.email, req.user.studentId);
    }

    if (updates.dateOfBirth === "") {
      updates.dateOfBirth = null;
    }

    const student = await Student.findOneAndUpdate(
      { _id: req.user.studentId, archivedAt: null },
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password -tokenVersion");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

const changeOwnPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const student = await Student.findOne({
      _id: req.user.studentId,
      archivedAt: null,
      status: "active",
    }).select("+password");

    if (!student || !student.password) {
      return res.status(404).json({
        success: false,
        message: "Student account not found",
      });
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, student.password);
    if (!isCurrentValid) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const isSamePassword = await bcrypt.compare(newPassword, student.password);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password",
      });
    }

    student.password = await bcrypt.hash(newPassword, 12);
    student.tokenVersion += 1;
    await student.save();

    const token = generateStudentToken(student);
    setTokenCookie(res, token);

    res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Public self-registration — no admin token required.
// Privileged fields (role, status, createdBy, etc.) are intentionally ignored.
const registerStudent = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, dateOfBirth, gender } = req.body;

    const normalizedEmail = email ? email.trim().toLowerCase() : null;

    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Email is required for self-registration",
      });
    }

    await ensureUniqueEmail(normalizedEmail);

    const hashedPassword = await bcrypt.hash(password, 12);

    const student = await Student.create({
      fullName,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      dateOfBirth: dateOfBirth || null,
      gender: gender || "prefer_not_to_say",
      // role, status, createdBy intentionally omitted — defaults apply
    });

    res.status(201).json({
      success: true,
      message: "Registration successful. You can now log in.",
      data: sanitizeStudent(student),
    });
  } catch (error) {
    next(error);
  }
};

// Archive instead of permanently deleting a student.
// This preserves links to historical financial records.
const archiveStudent = async (req, res, next) => {
  try {
    const student = await Student.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      {
        $set: {
          status: "inactive",
          archivedAt: new Date(),
        },
        $inc: { tokenVersion: 1 },
      },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.json({
      success: true,
      message: "Student archived successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStudent,
  registerStudent,
  getStudents,
  getStudentById,
  updateStudent,
  updateStudentStatus,
  loginStudent,
  logoutStudent,
  getOwnProfile,
  getOwnDashboard,
  updateOwnProfile,
  changeOwnPassword,
  archiveStudent,
};
