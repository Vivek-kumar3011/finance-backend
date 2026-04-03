// src/controllers/authController.js

const authService = require("../services/authService");
const { success, created } = require("../utils/response");

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    return created(res, { user }, "Account created successfully.");
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    return success(res, result, "Login successful.");
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    return success(res, { user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe };
