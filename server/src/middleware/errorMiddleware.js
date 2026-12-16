const errorMiddleware = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const isDuplicate = error.code === 11000;
  const isValidation =
    error.name === "ValidationError" || error.name === "CastError";
  const status =
    (isDuplicate && 409) ||
    (isValidation && 400) ||
    error.statusCode ||
    error.status ||
    500;

  if (status >= 500) {
    console.error(error);
  }

  let message = error.message || "Internal server error";
  if (isDuplicate) {
    message = "A record with this unique value already exists";
  } else if (error.name === "ValidationError") {
    message = "Validation failed";
  } else if (error.name === "CastError") {
    message = "Invalid request value";
  } else if (status >= 500 && process.env.NODE_ENV === "production") {
    message = "Internal server error";
  }

  return res.status(status).json({ success: false, message });
};

module.exports = errorMiddleware;
