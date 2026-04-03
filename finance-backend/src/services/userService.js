// src/services/userService.js

const db = require("../db");

const notFound = () => {
  const err = new Error("User not found.");
  err.statusCode = 404;
  err.isOperational = true;
  return err;
};

const sanitize = ({ password_hash, ...rest }) => rest;

/** List all users (admin view) */
const listUsers = () => {
  return db.get("users").map(sanitize).value();
};

/** Get a single user by ID */
const getUserById = (id) => {
  const user = db.get("users").find({ id }).value();
  if (!user) throw notFound();
  return sanitize(user);
};

/** Update a user's role — admin only */
const updateUserRole = (id, role, requestingUserId) => {
  const user = db.get("users").find({ id }).value();
  if (!user) throw notFound();

  // Prevent an admin from accidentally demoting themselves
  if (id === requestingUserId) {
    const err = new Error("You cannot change your own role.");
    err.statusCode = 400;
    err.isOperational = true;
    throw err;
  }

  db.get("users").find({ id }).assign({ role }).write();
  return sanitize(db.get("users").find({ id }).value());
};

/** Activate or deactivate a user */
const updateUserStatus = (id, status, requestingUserId) => {
  const user = db.get("users").find({ id }).value();
  if (!user) throw notFound();

  if (id === requestingUserId) {
    const err = new Error("You cannot deactivate your own account.");
    err.statusCode = 400;
    err.isOperational = true;
    throw err;
  }

  db.get("users").find({ id }).assign({ status }).write();
  return sanitize(db.get("users").find({ id }).value());
};

module.exports = { listUsers, getUserById, updateUserRole, updateUserStatus };
