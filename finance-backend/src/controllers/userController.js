// src/controllers/userController.js

const userService = require("../services/userService");
const { success } = require("../utils/response");

const listUsers = (req, res, next) => {
  try {
    const users = userService.listUsers();
    return success(res, { users, count: users.length });
  } catch (err) {
    next(err);
  }
};

const getUserById = (req, res, next) => {
  try {
    const user = userService.getUserById(req.params.id);
    return success(res, { user });
  } catch (err) {
    next(err);
  }
};

const updateUserRole = (req, res, next) => {
  try {
    const user = userService.updateUserRole(req.params.id, req.body.role, req.user.id);
    return success(res, { user }, "User role updated successfully.");
  } catch (err) {
    next(err);
  }
};

const updateUserStatus = (req, res, next) => {
  try {
    const user = userService.updateUserStatus(req.params.id, req.body.status, req.user.id);
    return success(res, { user }, "User status updated successfully.");
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, getUserById, updateUserRole, updateUserStatus };
