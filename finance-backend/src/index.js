// src/index.js
// Application entry point — sets up Express, middleware, routes, and starts server.

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const recordRoutes = require("./routes/records");
const dashboardRoutes = require("./routes/dashboard");
const errorHandler = require("./middleware/errorHandler");
const { error } = require("./utils/response");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Core Middleware ───────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// HTTP request logger (skip in test env)
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// ── Health Check ──────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Finance Backend API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/dashboard", dashboardRoutes);

// ── API Info ──────────────────────────────────────────────────────────────────
app.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Finance Backend API",
    version: "1.0.0",
    endpoints: {
      auth: {
        "POST /api/auth/register": "Register a new user",
        "POST /api/auth/login": "Login and receive JWT",
        "GET  /api/auth/me": "Get current user profile [auth]",
      },
      users: {
        "GET    /api/users": "List all users [admin]",
        "GET    /api/users/:id": "Get user by ID [admin]",
        "PATCH  /api/users/:id/role": "Update user role [admin]",
        "PATCH  /api/users/:id/status": "Activate/deactivate user [admin]",
      },
      records: {
        "GET    /api/records": "List records with filters & pagination [all]",
        "GET    /api/records/:id": "Get record by ID [all]",
        "POST   /api/records": "Create record [analyst, admin]",
        "PUT    /api/records/:id": "Update record [admin]",
        "DELETE /api/records/:id": "Soft-delete record [admin]",
      },
      dashboard: {
        "GET /api/dashboard/summary": "Total income, expenses, balance [all]",
        "GET /api/dashboard/recent": "Recent transactions [all]",
        "GET /api/dashboard/categories": "Category-wise breakdown [analyst, admin]",
        "GET /api/dashboard/top-categories": "Top spending/income categories [analyst, admin]",
        "GET /api/dashboard/trends/monthly": "Monthly trends [analyst, admin]",
        "GET /api/dashboard/trends/weekly": "Weekly trends [analyst, admin]",
      },
    },
  });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  error(res, `Route not found: ${req.method} ${req.path}`, 404);
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🚀  Finance Backend API running on http://localhost:${PORT}`);
    console.log(`📖  API overview:  http://localhost:${PORT}/api`);
    console.log(`❤️   Health check:  http://localhost:${PORT}/health`);
    console.log(`\n💡  Tip: Run "npm run seed" first to populate demo data.\n`);
  });
}

module.exports = app; // export for tests
