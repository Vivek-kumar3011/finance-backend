// src/utils/schemas.js
// All Zod validation schemas in one place.

const { z } = require("zod");
const { ROLES, RECORD_TYPES, RECORD_CATEGORIES, USER_STATUSES } = require("../config/constants");

// ── Auth ─────────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum([ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER]).optional().default(ROLES.VIEWER),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ── Users ─────────────────────────────────────────────────────────────────────
const updateRoleSchema = z.object({
  role: z.enum([ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER]),
});

const updateStatusSchema = z.object({
  status: z.enum(USER_STATUSES),
});

// ── Financial Records ─────────────────────────────────────────────────────────
const createRecordSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .positive("Amount must be positive")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  type: z.enum(RECORD_TYPES, {
    errorMap: () => ({ message: `Type must be one of: ${RECORD_TYPES.join(", ")}` }),
  }),
  category: z.string().min(1, "Category is required"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  notes: z.string().max(500).optional().default(""),
});

const updateRecordSchema = z.object({
  amount: z.number().positive().multipleOf(0.01).optional(),
  type: z.enum(RECORD_TYPES).optional(),
  category: z.string().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().max(500).optional(),
});

// ── Query Filters ─────────────────────────────────────────────────────────────
const recordFilterSchema = z.object({
  type: z.enum(RECORD_TYPES).optional(),
  category: z.string().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sort_by: z.enum(["date", "amount", "created_at"]).optional().default("date"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateRoleSchema,
  updateStatusSchema,
  createRecordSchema,
  updateRecordSchema,
  recordFilterSchema,
};
