const { z } = require("zod");

const addressSchema = z
  .object({
    street: z.string().trim().max(200).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    pincode: z.string().trim().max(20).optional(),
  })
  .optional();

const guardianSchema = z
  .object({
    name: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(20).optional(),
    relation: z.string().trim().max(50).optional(),
  })
  .optional();

const baseStudentFields = {
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Phone must be a 10-digit number"),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
  address: addressSchema,
  guardian: guardianSchema,
};

const createStudentSchema = z.object({
  ...baseStudentFields,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .optional()
    .or(z.literal("")),
});

const updateStudentSchema = createStudentSchema.partial();

const loginStudentSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(72),
});

const updateOwnProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email("Enter a valid email address").optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9]{10}$/, "Phone must be a 10-digit number")
      .optional(),
    dateOfBirth: z.string().nullable().optional(),
    gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
    address: addressSchema,
    guardian: guardianSchema,
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(72),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(72),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password")
      .max(72),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match",
    path: ["confirmPassword"],
  });

const registerStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Phone must be a 10-digit number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
});

module.exports = {
  createStudentSchema,
  registerStudentSchema,
  updateStudentSchema,
  loginStudentSchema,
  updateOwnProfileSchema,
  changePasswordSchema,
};
