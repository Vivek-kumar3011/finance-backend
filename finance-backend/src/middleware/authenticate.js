// src/middleware/authenticate.js
// Verifies JWT and attaches `req.user` to the request.

const jwt = require("jsonwebtoken");
const db = require("../db");
const { unauthorized } = require("../utils/response");

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized(res, "No token provided. Please log in.");
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Re-fetch user to catch status/role changes after token issuance
    const user = db.get("users").find({ id: decoded.id }).value();

    if (!user) {
      return unauthorized(res, "Token is invalid — user not found.");
    }

    if (user.status === "inactive") {
      return unauthorized(res, "Account is inactive. Contact an administrator.");
    }

    // Attach a safe user object (no password hash)
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return unauthorized(res, "Token has expired. Please log in again.");
    }
    return unauthorized(res, "Invalid token.");
  }
};

module.exports = authenticate;
