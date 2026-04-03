// src/controllers/dashboardController.js

const dashboardService = require("../services/dashboardService");
const { success } = require("../utils/response");

const getSummary = (req, res, next) => {
  try {
    const summary = dashboardService.getSummary();
    return success(res, { summary });
  } catch (err) {
    next(err);
  }
};

const getCategoryBreakdown = (req, res, next) => {
  try {
    const breakdown = dashboardService.getCategoryBreakdown();
    return success(res, { breakdown });
  } catch (err) {
    next(err);
  }
};

const getMonthlyTrends = (req, res, next) => {
  try {
    const months = parseInt(req.query.months) || 6;
    if (months < 1 || months > 24) {
      return res.status(400).json({ success: false, message: "months must be between 1 and 24." });
    }
    const trends = dashboardService.getMonthlyTrends(months);
    return success(res, { trends, period: `Last ${months} months` });
  } catch (err) {
    next(err);
  }
};

const getWeeklyTrends = (req, res, next) => {
  try {
    const weeks = parseInt(req.query.weeks) || 8;
    if (weeks < 1 || weeks > 52) {
      return res.status(400).json({ success: false, message: "weeks must be between 1 and 52." });
    }
    const trends = dashboardService.getWeeklyTrends(weeks);
    return success(res, { trends, period: `Last ${weeks} weeks` });
  } catch (err) {
    next(err);
  }
};

const getRecentActivity = (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const records = dashboardService.getRecentActivity(limit);
    return success(res, { records, count: records.length });
  } catch (err) {
    next(err);
  }
};

const getTopCategories = (req, res, next) => {
  try {
    const type = req.query.type === "income" ? "income" : "expense";
    const topN = Math.min(parseInt(req.query.top) || 5, 20);
    const categories = dashboardService.getTopCategories(type, topN);
    return success(res, { type, categories });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
};
