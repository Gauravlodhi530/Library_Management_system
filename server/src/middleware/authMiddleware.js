const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Student = require("../models/Student");

const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role === "admin") {
      const admin = await Admin.findById(decoded.id).select(
        "_id isActive tokenVersion"
      );

      if (
        !admin ||
        !admin.isActive ||
        admin.tokenVersion !== decoded.tokenVersion
      ) {
        return res.status(401).json({
          success: false,
          message: "Session expired. Please log in again.",
        });
      }

      req.user = {
        id: admin._id.toString(),
        role: "admin",
        tokenVersion: admin.tokenVersion,
      };
    } else if (decoded.role === "student") {
      const student = await Student.findById(
        decoded.studentId || decoded.id
      ).select("_id archivedAt status tokenVersion");

      if (
        !student ||
        student.archivedAt ||
        student.status !== "active" ||
        student.tokenVersion !== decoded.tokenVersion
      ) {
        return res.status(401).json({
          success: false,
          message: "Session expired. Please log in again.",
        });
      }

      req.user = {
        id: student._id.toString(),
        studentId: student._id.toString(),
        role: "student",
        tokenVersion: student.tokenVersion,
      };
    } else {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication role",
      });
    }

    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    return next(error);
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
};

const studentOnly = (req, res, next) => {
  if (req.user?.role !== "student" || !req.user?.studentId) {
    return res.status(403).json({
      success: false,
      message: "Student access required",
    });
  }

  next();
};

module.exports = {
  protect,
  adminOnly,
  studentOnly,
};