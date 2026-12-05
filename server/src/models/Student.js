const mongoose = require("mongoose");
const crypto = require("crypto");

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      unique: true,
      index: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
      unique: true,
    },

    password: {
      type: String,
      select: false,
      default: null,
      required: true,
    },

    role: {
      type: String,
      enum: ["student"],
      default: "student",
    },

    tokenVersion: {
      type: Number,
      default: 0,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
      default: "prefer_not_to_say",
    },

    address: {
      street: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      pincode: { type: String, trim: true, default: "" },
    },

    profilePhoto: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    archivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Generate a unique library student ID.
studentSchema.pre("validate", function () {
  if (!this.studentId) {
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    this.studentId = `LIB-${Date.now()}-${suffix}`;
  }
});

studentSchema.index({ fullName: "text", studentId: "text", phone: "text" });
studentSchema.index({ email: 1 });

module.exports = mongoose.model("Student", studentSchema);