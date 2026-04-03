// src/middleware/authorize.js
// Role-based access control using the permission matrix.
// Usage: authorize("records:create") or authorize("users:read")

const { PERMISSIONS } = require("../config/constants");
const { forbidden } = require("../utils/response");

/**
 * Returns an Express middleware that checks whether the authenticated user's
 * role is allowed to perform the given action.
 *
 * @param {string} permission  — Key from the PERMISSIONS matrix, e.g. "records:create"
 */
const authorize = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      // Should not happen if authenticate runs first, but defensive check
      return forbidden(res, "Authentication required.");
    }

    const allowedRoles = PERMISSIONS[permission];

    if (!allowedRoles) {
      // Unknown permission key — deny by default (fail secure)
      console.warn(`[WARN] Unknown permission key requested: "${permission}"`);
      return forbidden(res, "Permission not defined.");
    }

    if (!allowedRoles.includes(req.user.role)) {
      return forbidden(
        res,
        `Your role (${req.user.role}) is not allowed to perform this action.`
      );
    }

    next();
  };
};

module.exports = authorize;
