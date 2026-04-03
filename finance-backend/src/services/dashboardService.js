// src/services/dashboardService.js
// All aggregation and analytics logic lives here.
// Intentionally kept separate from the records CRUD service.

const db = require("../db");

/** Pull all non-deleted records once and reuse across helpers */
const getActiveRecords = () =>
  db.get("financial_records").filter({ is_deleted: false }).value();

// ─────────────────────────────────────────────────────────────────────────────
// 1. High-level summary
// ─────────────────────────────────────────────────────────────────────────────
const getSummary = () => {
  const records = getActiveRecords();

  let total_income = 0;
  let total_expenses = 0;

  for (const r of records) {
    if (r.type === "income") total_income += r.amount;
    else total_expenses += r.amount;
  }

  return {
    total_income: round(total_income),
    total_expenses: round(total_expenses),
    net_balance: round(total_income - total_expenses),
    total_records: records.length,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Category-wise breakdown
// ─────────────────────────────────────────────────────────────────────────────
const getCategoryBreakdown = () => {
  const records = getActiveRecords();
  const map = {};

  for (const r of records) {
    if (!map[r.category]) {
      map[r.category] = { category: r.category, total_income: 0, total_expenses: 0, count: 0 };
    }
    if (r.type === "income") map[r.category].total_income += r.amount;
    else map[r.category].total_expenses += r.amount;
    map[r.category].count += 1;
  }

  return Object.values(map)
    .map((c) => ({
      ...c,
      total_income: round(c.total_income),
      total_expenses: round(c.total_expenses),
      net: round(c.total_income - c.total_expenses),
    }))
    .sort((a, b) => b.total_expenses + b.total_income - (a.total_expenses + a.total_income));
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Monthly trends (last N months)
// ─────────────────────────────────────────────────────────────────────────────
const getMonthlyTrends = (months = 6) => {
  const records = getActiveRecords();
  const map = {};

  // Pre-populate the last `months` months with zero values
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map[key] = { month: key, income: 0, expenses: 0, net: 0, count: 0 };
  }

  for (const r of records) {
    const key = r.date.substring(0, 7); // "YYYY-MM"
    if (!map[key]) continue; // outside our window
    if (r.type === "income") map[key].income += r.amount;
    else map[key].expenses += r.amount;
    map[key].count += 1;
  }

  return Object.values(map).map((m) => ({
    ...m,
    income: round(m.income),
    expenses: round(m.expenses),
    net: round(m.income - m.expenses),
  }));
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. Weekly trends (last N weeks)
// ─────────────────────────────────────────────────────────────────────────────
const getWeeklyTrends = (weeks = 8) => {
  const records = getActiveRecords();
  const map = {};

  const now = new Date();

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - i * 7 - now.getDay());
    const key = weekStart.toISOString().split("T")[0];
    map[key] = { week_start: key, income: 0, expenses: 0, net: 0, count: 0 };
  }

  for (const r of records) {
    const d = new Date(r.date);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().split("T")[0];
    if (!map[key]) continue;
    if (r.type === "income") map[key].income += r.amount;
    else map[key].expenses += r.amount;
    map[key].count += 1;
  }

  return Object.values(map).map((w) => ({
    ...w,
    income: round(w.income),
    expenses: round(w.expenses),
    net: round(w.income - w.expenses),
  }));
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. Recent activity
// ─────────────────────────────────────────────────────────────────────────────
const getRecentActivity = (limit = 10) => {
  return getActiveRecords()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, limit);
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. Top categories by spend / income
// ─────────────────────────────────────────────────────────────────────────────
const getTopCategories = (type = "expense", topN = 5) => {
  const records = getActiveRecords().filter((r) => r.type === type);
  const map = {};

  for (const r of records) {
    map[r.category] = (map[r.category] || 0) + r.amount;
  }

  return Object.entries(map)
    .map(([category, total]) => ({ category, total: round(total) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, topN);
};

// ─────────────────────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────────────────────
const round = (n) => Math.round(n * 100) / 100;

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
};
