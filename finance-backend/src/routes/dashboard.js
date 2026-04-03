// src/routes/dashboard.js

const express = require("express");
const router = express.Router();

const dashboardController = require("../controllers/dashboardController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

router.use(authenticate);

// GET /api/dashboard/summary        — all roles
router.get("/summary", authorize("dashboard:summary"), dashboardController.getSummary);

// GET /api/dashboard/recent         — all roles
router.get("/recent", authorize("dashboard:summary"), dashboardController.getRecentActivity);

// GET /api/dashboard/categories     — analyst, admin
router.get("/categories", authorize("dashboard:insights"), dashboardController.getCategoryBreakdown);

// GET /api/dashboard/top-categories — analyst, admin
router.get("/top-categories", authorize("dashboard:insights"), dashboardController.getTopCategories);

// GET /api/dashboard/trends/monthly — analyst, admin
router.get("/trends/monthly", authorize("dashboard:insights"), dashboardController.getMonthlyTrends);

// GET /api/dashboard/trends/weekly  — analyst, admin
router.get("/trends/weekly", authorize("dashboard:insights"), dashboardController.getWeeklyTrends);

module.exports = router;
