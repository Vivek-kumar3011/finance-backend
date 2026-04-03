// src/db/index.js
// lowdb v1 — synchronous JSON file store
// Acts as our lightweight "database" layer

const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");
const fs = require("fs");

const DB_PATH = process.env.DB_PATH || "./data/db.json";
const dir = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const adapter = new FileSync(path.resolve(DB_PATH));
const db = low(adapter);

// ── Default schema ─────────────────────────────────────────────────────────
db.defaults({
  users: [],
  financial_records: [],
}).write();

module.exports = db;
