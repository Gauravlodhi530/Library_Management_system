const { rateLimit } = require("express-rate-limit");

const createRateLimiter = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

module.exports = {
  adminLogin: createRateLimiter(
    15 * 60 * 1000,
    10,
    "Too many login attempts. Please try again later."
  ),
  studentLogin: createRateLimiter(
    15 * 60 * 1000,
    10,
    "Too many login attempts. Please try again later."
  ),
  studentRegistration: createRateLimiter(
    60 * 60 * 1000,
    10,
    "Too many registration attempts. Please try again later."
  ),
  adminSetup: createRateLimiter(
    60 * 60 * 1000,
    5,
    "Too many setup attempts. Please try again later."
  ),
};
