const bcrypt = require("bcryptjs");
const { timingSafeEqual } = require("crypto");
const Admin = require("../models/Admin");
const {
  signAuthToken,
  setTokenCookie,
  clearTokenCookie,
} = require("../utils/authToken");

const generateToken = (admin) => {
  return signAuthToken({
    id: admin._id.toString(),
    role: "admin",
    tokenVersion: admin.tokenVersion,
  });
};

// Create the first admin only.
const setupAdmin = async (req, res, next) => {
  try {
    const { name, email, password, setupKey } = req.body;

    const suppliedKey = Buffer.from(setupKey || "");
    const expectedKey = Buffer.from(process.env.ADMIN_SETUP_KEY || "");

    if (
      expectedKey.length === 0 ||
      suppliedKey.length !== expectedKey.length ||
      !timingSafeEqual(suppliedKey, expectedKey)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid setup key",
      });
    }

    const adminExists = await Admin.exists({});

    if (adminExists) {
      return res.status(403).json({
        success: false,
        message: "Initial admin setup is already complete",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await Admin.create({
      name,
      email,
      password: hashedPassword,
    });
    const token = generateToken(admin);
    setTokenCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Initial admin created successfully",
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin login.
const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your admin account is inactive",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    const token = generateToken(admin);

    setTokenCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Return the currently authenticated admin.
const getAdminProfile = async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.user.id).select(
      "-password -tokenVersion",
    );

    if (!admin || !admin.isActive) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found",
      });
    }

    return res.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    next(error);
  }
};

// Revoke all tokens issued before this logout.
const logoutAdmin = async (req, res, next) => {
  try {
    await Admin.findByIdAndUpdate(req.user.id, {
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

module.exports = {
  setupAdmin,
  loginAdmin,
  getAdminProfile,
  logoutAdmin,
};
