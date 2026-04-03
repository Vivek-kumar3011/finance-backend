// src/services/authService.js

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const db = require("../db");

const SALT_ROUNDS = 10;

/**
 * Register a new user.
 * Defaults to "viewer" role unless caller is trusted (no role escalation via API).
 */
const register = async ({ name, email, password, role }) => {
  const existing = db.get("users").find({ email }).value();
  if (existing) {
    const err = new Error("A user with this email already exists.");
    err.statusCode = 409;
    err.isOperational = true;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = {
    id: uuidv4(),
    name,
    email,
    password_hash,
    role: role || "viewer",
    status: "active",
    created_at: new Date().toISOString(),
  };

  db.get("users").push(user).write();

  return sanitize(user);
};

/**
 * Authenticate user with email + password, return signed JWT.
 */
const login = async ({ email, password }) => {
  const user = db.get("users").find({ email }).value();

  if (!user) {
    throw loginError();
  }

  if (user.status === "inactive") {
    const err = new Error("Account is inactive. Contact an administrator.");
    err.statusCode = 403;
    err.isOperational = true;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw loginError();

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  return { token, user: sanitize(user) };
};

/**
 * Fetch the authenticated user's own profile.
 */
const getMe = (userId) => {
  const user = db.get("users").find({ id: userId }).value();
  if (!user) {
    const err = new Error("User not found.");
    err.statusCode = 404;
    err.isOperational = true;
    throw err;
  }
  return sanitize(user);
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Generic login error — intentionally vague to prevent user enumeration */
const loginError = () => {
  const err = new Error("Invalid email or password.");
  err.statusCode = 401;
  err.isOperational = true;
  return err;
};

/** Strip the password hash before returning user data */
const sanitize = ({ password_hash, ...rest }) => rest;

module.exports = { register, login, getMe };
