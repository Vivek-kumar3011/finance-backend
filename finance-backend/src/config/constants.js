// src/config/constants.js

const ROLES = {
  ADMIN: "admin",
  ANALYST: "analyst",
  VIEWER: "viewer",
};

// ── Permission matrix ────────────────────────────────────────────────────────
// Maps each role to the set of actions it may perform.
const PERMISSIONS = {
  // Financial Records
  "records:create": [ROLES.ADMIN, ROLES.ANALYST],
  "records:read":   [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  "records:update": [ROLES.ADMIN],
  "records:delete": [ROLES.ADMIN],

  // Dashboard / Analytics
  "dashboard:summary":   [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  "dashboard:insights":  [ROLES.ADMIN, ROLES.ANALYST],

  // User Management
  "users:read":         [ROLES.ADMIN],
  "users:create":       [ROLES.ADMIN],
  "users:update_role":  [ROLES.ADMIN],
  "users:update_status":[ROLES.ADMIN],
};

const RECORD_TYPES = ["income", "expense"];

const RECORD_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investment",
  "Rent",
  "Food",
  "Utilities",
  "Travel",
  "Marketing",
  "Equipment",
  "Healthcare",
  "Entertainment",
  "Miscellaneous",
];

const USER_STATUSES = ["active", "inactive"];

module.exports = { ROLES, PERMISSIONS, RECORD_TYPES, RECORD_CATEGORIES, USER_STATUSES };
