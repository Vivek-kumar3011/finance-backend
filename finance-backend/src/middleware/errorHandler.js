// src/middleware/errorHandler.js
// Global Express error handler — must be registered last.

const { error } = require("../utils/response");

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const isDev = process.env.NODE_ENV === "development";

  console.error(`[ERROR] ${req.method} ${req.path} →`, err.message);
  if (isDev) console.error(err.stack);

  const statusCode = err.statusCode || 500;
  const message = err.isOperational
    ? err.message
    : "An unexpected error occurred. Please try again later.";

  return error(res, message, statusCode, isDev ? { stack: err.stack } : undefined);
};

module.exports = errorHandler;
