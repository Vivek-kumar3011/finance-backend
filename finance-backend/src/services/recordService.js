// src/services/recordService.js

const { v4: uuidv4 } = require("uuid");
const db = require("../db");

const notFound = () => {
  const err = new Error("Financial record not found.");
  err.statusCode = 404;
  err.isOperational = true;
  return err;
};

/**
 * Fetch records with optional filtering, sorting, and pagination.
 *
 * Filters: type, category, start_date, end_date
 * Sort:    date | amount | created_at  (asc | desc)
 * Pagination: page, limit
 */
const listRecords = ({ type, category, start_date, end_date, page, limit, sort_by, order }) => {
  let records = db
    .get("financial_records")
    .filter({ is_deleted: false })
    .value();

  // ── Filters ──────────────────────────────────────────────────────────────
  if (type) {
    records = records.filter((r) => r.type === type);
  }

  if (category) {
    const cat = category.toLowerCase();
    records = records.filter((r) => r.category.toLowerCase().includes(cat));
  }

  if (start_date) {
    records = records.filter((r) => r.date >= start_date);
  }

  if (end_date) {
    records = records.filter((r) => r.date <= end_date);
  }

  // ── Sorting ───────────────────────────────────────────────────────────────
  records.sort((a, b) => {
    let va = a[sort_by];
    let vb = b[sort_by];

    if (sort_by === "amount") {
      va = parseFloat(va);
      vb = parseFloat(vb);
    }

    if (va < vb) return order === "asc" ? -1 : 1;
    if (va > vb) return order === "asc" ? 1 : -1;
    return 0;
  });

  // ── Pagination ────────────────────────────────────────────────────────────
  const total = records.length;
  const start = (page - 1) * limit;
  const items = records.slice(start, start + limit);

  return { items, total, page, limit };
};

/** Get a single record by ID (excludes soft-deleted) */
const getRecordById = (id) => {
  const record = db.get("financial_records").find({ id, is_deleted: false }).value();
  if (!record) throw notFound();
  return record;
};

/** Create a new financial record */
const createRecord = (data, userId) => {
  const record = {
    id: uuidv4(),
    amount: data.amount,
    type: data.type,
    category: data.category,
    date: data.date,
    notes: data.notes || "",
    created_by: userId,
    is_deleted: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.get("financial_records").push(record).write();
  return record;
};

/** Update an existing record (partial update / PATCH semantics) */
const updateRecord = (id, updates) => {
  const record = db.get("financial_records").find({ id, is_deleted: false }).value();
  if (!record) throw notFound();

  db.get("financial_records")
    .find({ id })
    .assign({ ...updates, updated_at: new Date().toISOString() })
    .write();

  return db.get("financial_records").find({ id }).value();
};

/** Soft-delete a record (sets is_deleted = true) */
const deleteRecord = (id) => {
  const record = db.get("financial_records").find({ id, is_deleted: false }).value();
  if (!record) throw notFound();

  db.get("financial_records")
    .find({ id })
    .assign({ is_deleted: true, updated_at: new Date().toISOString() })
    .write();

  return { id, deleted: true };
};

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };
