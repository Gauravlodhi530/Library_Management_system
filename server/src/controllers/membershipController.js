const Student = require("../models/Student");
const MembershipPlan = require("../models/MembershipPlan");
const Membership = require("../models/Membership");
const { calculateExpiry } = require("../utils/membershipDate");

// Create a pending membership.
const createMembership = async (req, res, next) => {
  try {
    const { studentId, planId } = req.body;

    const [student, plan] = await Promise.all([
      Student.findOne({
        _id: studentId,
        archivedAt: null,
      }),
      MembershipPlan.findOne({
        _id: planId,
        isActive: true,
      }),
    ]);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    if (student.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Cannot assign membership to an inactive student",
      });
    }

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Active membership plan not found",
      });
    }

    const membership = await Membership.create({
      student: student._id,
      plan: plan._id,
      planSnapshot: {
        name: plan.name,
        feePaise: plan.feePaise,
        durationMonths: plan.durationMonths,
      },
      amountPaise: plan.feePaise,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Pending membership created. Confirm payment to activate it.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

// Activate membership after admin confirms a cash/manual UPI payment.
const activateMembership = async (req, res, next) => {
  try {
    const { paymentMode, paymentReference } = req.body;

    const membership = await Membership.findById(req.params.id);

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Membership not found",
      });
    }

    if (membership.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending memberships can be activated",
      });
    }

    const student = await Student.findById(membership.student);

    if (!student || student.status !== "active" || student.archivedAt) {
      return res.status(400).json({
        success: false,
        message: "Student is inactive or unavailable",
      });
    }

    // Find the latest active/scheduled membership for renewal sequencing.
    const previous = await Membership.findOne({
      student: membership.student,
      status: { $in: ["active", "scheduled"] },
      expiresAt: { $ne: null },
    }).sort({ expiresAt: -1 });

    const now = new Date();

    // If renewing early, the next membership begins when the current one ends.
    const startDate =
      previous && previous.expiresAt > now
        ? previous.expiresAt
        : now;

    const expiresAt = calculateExpiry(
      startDate,
      membership.planSnapshot.durationMonths
    );

    membership.startDate = startDate;
    membership.expiresAt = expiresAt;
    membership.status = startDate > now ? "scheduled" : "active";

    membership.previousMembership = previous?._id || null;

    membership.payment = {
      mode: paymentMode,
      reference: paymentReference || null,
      confirmedAt: now,
    };

    await membership.save();

    res.json({
      success: true,
      message:
        membership.status === "scheduled"
          ? "Payment confirmed. Renewal is scheduled."
          : "Payment confirmed. Membership activated.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

// List memberships, with optional student and status filters.
const getMemberships = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.studentId) {
      filter.student = req.query.studentId;
    }

    if (
      ["pending", "active", "scheduled", "expired", "cancelled"].includes(
        req.query.status
      )
    ) {
      filter.status = req.query.status;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const [memberships, total] = await Promise.all([
      Membership.find(filter)
        .populate("student", "studentId fullName phone")
        .populate("plan", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Membership.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: memberships,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get one membership.
const getMembershipById = async (req, res, next) => {
  try {
    const membership = await Membership.findById(req.params.id)
      .populate("student", "studentId fullName phone email")
      .populate("plan", "name");

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Membership not found",
      });
    }

    res.json({ success: true, data: membership });
  } catch (error) {
    next(error);
  }
};

// View complete membership history of a student.
const getStudentMembershipHistory = async (req, res, next) => {
  try {
    const memberships = await Membership.find({
      student: req.params.studentId,
    })
      .populate("plan", "name")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: memberships.length,
      data: memberships,
    });
  } catch (error) {
    next(error);
  }
};

// Cancel a membership — allowed for pending, active, and scheduled.
const deleteMembership = async (req, res, next) => {
  try {
    const membership = await Membership.findById(req.params.id);

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Membership not found",
      });
    }

    const cancellable = ["pending", "active", "scheduled"];

    if (!cancellable.includes(membership.status)) {
      return res.status(400).json({
        success: false,
        message: "Only pending, active, or scheduled memberships can be cancelled",
      });
    }

    // Soft cancel — keep the record for audit history
    membership.status = "cancelled";
    membership.cancelledAt = new Date();
    membership.cancelledBy = req.user.id;
    await membership.save();

    res.json({
      success: true,
      message: "Membership cancelled successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMembership,
  activateMembership,
  getMemberships,
  getMembershipById,
  getStudentMembershipHistory,
  deleteMembership,
};