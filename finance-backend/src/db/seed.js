// src/db/seed.js
// Run once: `npm run seed`
// Creates default users and sample financial records.

require("dotenv").config();
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const db = require("./index");

const SALT_ROUNDS = 10;

async function seed() {
  console.log("🌱  Starting seed...");

  // ── Clear existing data ──────────────────────────────────────────────────
  db.set("users", []).write();
  db.set("financial_records", []).write();

  // ── Users ────────────────────────────────────────────────────────────────
  const password = await bcrypt.hash("password123", SALT_ROUNDS);

  const users = [
    {
      id: uuidv4(),
      name: "Alice Admin",
      email: "admin@finance.dev",
      password_hash: password,
      role: "admin",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: uuidv4(),
      name: "Bob Analyst",
      email: "analyst@finance.dev",
      password_hash: password,
      role: "analyst",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: uuidv4(),
      name: "Carol Viewer",
      email: "viewer@finance.dev",
      password_hash: password,
      role: "viewer",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: uuidv4(),
      name: "Dave Inactive",
      email: "inactive@finance.dev",
      password_hash: password,
      role: "viewer",
      status: "inactive",
      created_at: new Date().toISOString(),
    },
  ];

  db.get("users").push(...users).write();

  // ── Financial Records ────────────────────────────────────────────────────
  const adminId = users[0].id;
  const categories = ["Salary", "Rent", "Food", "Utilities", "Travel", "Marketing", "Equipment", "Miscellaneous"];
  const types = ["income", "expense"];

  const records = [];
  const now = new Date();

  // Generate 40 realistic records spread across last 6 months
  for (let i = 0; i < 40; i++) {
    const daysAgo = Math.floor(Math.random() * 180);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    const type = types[Math.floor(Math.random() * types.length)];
    const category = type === "income"
      ? ["Salary", "Freelance", "Investment"][Math.floor(Math.random() * 3)]
      : categories[Math.floor(Math.random() * categories.length)];

    const amount =
      type === "income"
        ? parseFloat((Math.random() * 9000 + 1000).toFixed(2))
        : parseFloat((Math.random() * 3000 + 50).toFixed(2));

    records.push({
      id: uuidv4(),
      amount,
      type,
      category,
      date: date.toISOString().split("T")[0],
      notes: `${type === "income" ? "Received" : "Paid for"} ${category.toLowerCase()}`,
      created_by: adminId,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  db.get("financial_records").push(...records).write();

  console.log(`✅  Seeded ${users.length} users and ${records.length} financial records.`);
  console.log("\n📋  Login credentials (all passwords: password123):");
  users.forEach((u) =>
    console.log(`   ${u.role.padEnd(10)} → ${u.email}`)
  );
}

seed().catch(console.error);
