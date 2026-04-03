// src/routes/users.js
// All routes here require:  (1) authentication  (2) admin role

const express = require("express");
const router = express.Router();

const userController = require("../controllers/userController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const { updateRoleSchema, updateStatusSchema } = require("../utils/schemas");

// Apply auth + admin check to every route in this file
router.use(authenticate, authorize("users:read"));

// GET  /api/users
router.get("/", userController.listUsers);

// GET  /api/users/:id
router.get("/:id", userController.getUserById);

// PATCH /api/users/:id/role
router.patch(
  "/:id/role",
  authorize("users:update_role"),
  validate(updateRoleSchema),
  userController.updateUserRole
);

// PATCH /api/users/:id/status
router.patch(
  "/:id/status",
  authorize("users:update_status"),
  validate(updateStatusSchema),
  userController.updateUserStatus
);

module.exports = router;
