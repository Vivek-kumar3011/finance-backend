// src/tests/run.js
// Lightweight integration tests using native fetch (Node 18+).
// Run: npm test
// Each test calls the live API and checks the response shape + status.

require("dotenv").config();

const BASE = `http://localhost:${process.env.PORT || 3000}/api`;

let passed = 0;
let failed = 0;

// ── Test Helpers ──────────────────────────────────────────────────────────────

const req = async (method, path, body, token) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
};

const assert = (label, condition, detail = "") => {
  if (condition) {
    console.log(`  ✅  ${label}`);
    passed++;
  } else {
    console.log(`  ❌  ${label}${detail ? " → " + detail : ""}`);
    failed++;
  }
};

// ── Test Suites ───────────────────────────────────────────────────────────────

async function testAuth() {
  console.log("\n📦  AUTH");

  // Register
  const reg = await req("POST", "/auth/register", {
    name: "Test User",
    email: `test_${Date.now()}@test.com`,
    password: "password123",
  });
  assert("POST /auth/register → 201", reg.status === 201);
  assert("Register returns user", !!reg.body.data?.user?.id);

  // Duplicate register
  const dup = await req("POST", "/auth/register", {
    name: "Test User",
    email: reg.body.data.user.email,
    password: "password123",
  });
  assert("Duplicate email → 409", dup.status === 409);

  // Login with wrong password
  const badLogin = await req("POST", "/auth/login", {
    email: reg.body.data.user.email,
    password: "wrongpassword",
  });
  assert("Wrong password → 401", badLogin.status === 401);

  // Login success
  const login = await req("POST", "/auth/login", {
    email: reg.body.data.user.email,
    password: "password123",
  });
  assert("POST /auth/login → 200", login.status === 200);
  assert("Login returns token", !!login.body.data?.token);

  const token = login.body.data.token;

  // GET /me
  const me = await req("GET", "/auth/me", null, token);
  assert("GET /auth/me → 200", me.status === 200);
  assert("/auth/me returns user email", me.body.data?.user?.email === reg.body.data.user.email);

  // No token
  const noToken = await req("GET", "/auth/me");
  assert("No token → 401", noToken.status === 401);

  // Validation — missing fields
  const invalid = await req("POST", "/auth/register", { name: "X" });
  assert("Missing fields → 400", invalid.status === 400);
  assert("Validation errors array", Array.isArray(invalid.body.errors));

  return token; // viewer token
}

async function testAdminFlow(adminToken) {
  console.log("\n📦  USERS (admin)");

  const users = await req("GET", "/users", null, adminToken);
  assert("GET /users → 200 (admin)", users.status === 200);
  assert("Users is array", Array.isArray(users.body.data?.users));
  assert("No password_hash exposed", !JSON.stringify(users.body).includes("password_hash"));

  // Get first non-admin user id
  const target = users.body.data.users.find((u) => u.role !== "admin");
  if (!target) {
    console.log("  ⚠️   No non-admin user found to test role/status update.");
    return;
  }

  // Update role
  const roleUp = await req("PATCH", `/users/${target.id}/role`, { role: "analyst" }, adminToken);
  assert("PATCH /users/:id/role → 200", roleUp.status === 200);
  assert("Role updated", roleUp.body.data?.user?.role === "analyst");

  // Update status
  const statusUp = await req("PATCH", `/users/${target.id}/status`, { status: "inactive" }, adminToken);
  assert("PATCH /users/:id/status → 200", statusUp.status === 200);
  assert("Status updated", statusUp.body.data?.user?.status === "inactive");

  // Restore
  await req("PATCH", `/users/${target.id}/status`, { status: "active" }, adminToken);
  await req("PATCH", `/users/${target.id}/role`, { role: "viewer" }, adminToken);

  // Invalid role value
  const badRole = await req("PATCH", `/users/${target.id}/role`, { role: "superuser" }, adminToken);
  assert("Invalid role → 400", badRole.status === 400);
}

async function testRecords(adminToken, viewerToken) {
  console.log("\n📦  RECORDS");

  const today = new Date().toISOString().split("T")[0];

  // Create record (admin)
  const create = await req("POST", "/records", {
    amount: 1500.50,
    type: "income",
    category: "Salary",
    date: today,
    notes: "Monthly salary",
  }, adminToken);
  assert("POST /records → 201 (admin)", create.status === 201);
  const recordId = create.body.data?.record?.id;
  assert("Record has ID", !!recordId);

  // Viewer cannot create
  const viewerCreate = await req("POST", "/records", {
    amount: 100,
    type: "expense",
    category: "Food",
    date: today,
  }, viewerToken);
  assert("Viewer POST /records → 403", viewerCreate.status === 403);

  // List records
  const list = await req("GET", "/records", null, viewerToken);
  assert("GET /records → 200", list.status === 200);
  assert("Pagination shape present", !!list.body.data?.pagination);
  assert("Items is array", Array.isArray(list.body.data?.items));

  // Filter by type
  const filtered = await req("GET", "/records?type=income&limit=5", null, adminToken);
  assert("Filter by type works", filtered.status === 200);
  assert("All items are income", filtered.body.data.items.every((r) => r.type === "income"));

  // Get single record
  const single = await req("GET", `/records/${recordId}`, null, viewerToken);
  assert("GET /records/:id → 200", single.status === 200);
  assert("Correct record returned", single.body.data?.record?.id === recordId);

  // Non-existent record
  const notFound = await req("GET", "/records/nonexistent-id", null, adminToken);
  assert("GET unknown record → 404", notFound.status === 404);

  // Update record (admin)
  const update = await req("PUT", `/records/${recordId}`, { notes: "Updated note" }, adminToken);
  assert("PUT /records/:id → 200 (admin)", update.status === 200);
  assert("Notes updated", update.body.data?.record?.notes === "Updated note");

  // Viewer cannot update
  const viewerUpdate = await req("PUT", `/records/${recordId}`, { notes: "Hack" }, viewerToken);
  assert("Viewer PUT /records/:id → 403", viewerUpdate.status === 403);

  // Delete record (admin)
  const del = await req("DELETE", `/records/${recordId}`, null, adminToken);
  assert("DELETE /records/:id → 200 (admin)", del.status === 200);

  // Deleted record not found
  const afterDel = await req("GET", `/records/${recordId}`, null, adminToken);
  assert("Deleted record → 404", afterDel.status === 404);

  // Validation: missing required fields
  const badCreate = await req("POST", "/records", { amount: -50, type: "unknown" }, adminToken);
  assert("Invalid record → 400", badCreate.status === 400);
}

async function testDashboard(adminToken, viewerToken, analystToken) {
  console.log("\n📦  DASHBOARD");

  // Summary — all roles
  for (const [label, token] of [["admin", adminToken], ["viewer", viewerToken], ["analyst", analystToken]]) {
    const r = await req("GET", "/dashboard/summary", null, token);
    assert(`GET /dashboard/summary → 200 (${label})`, r.status === 200);
    assert(`Summary has net_balance (${label})`, typeof r.body.data?.summary?.net_balance === "number");
  }

  // Recent activity — all roles
  const recent = await req("GET", "/dashboard/recent?limit=5", null, viewerToken);
  assert("GET /dashboard/recent → 200", recent.status === 200);
  assert("Recent is array", Array.isArray(recent.body.data?.records));

  // Categories — analyst + admin only
  const catAdmin = await req("GET", "/dashboard/categories", null, adminToken);
  assert("GET /dashboard/categories → 200 (admin)", catAdmin.status === 200);

  const catAnalyst = await req("GET", "/dashboard/categories", null, analystToken);
  assert("GET /dashboard/categories → 200 (analyst)", catAnalyst.status === 200);

  const catViewer = await req("GET", "/dashboard/categories", null, viewerToken);
  assert("GET /dashboard/categories → 403 (viewer)", catViewer.status === 403);

  // Monthly trends
  const monthly = await req("GET", "/dashboard/trends/monthly?months=3", null, adminToken);
  assert("GET /dashboard/trends/monthly → 200", monthly.status === 200);
  assert("Trends has 3 months", monthly.body.data?.trends?.length === 3);

  // Weekly trends
  const weekly = await req("GET", "/dashboard/trends/weekly?weeks=4", null, analystToken);
  assert("GET /dashboard/trends/weekly → 200", weekly.status === 200);
  assert("Trends has 4 weeks", weekly.body.data?.trends?.length === 4);

  // Top categories
  const top = await req("GET", "/dashboard/top-categories?type=expense&top=3", null, adminToken);
  assert("GET /dashboard/top-categories → 200", top.status === 200);

  // Viewer blocked from insights
  const viewerTop = await req("GET", "/dashboard/top-categories", null, viewerToken);
  assert("GET /dashboard/top-categories → 403 (viewer)", viewerTop.status === 403);
}

// ── Main runner ───────────────────────────────────────────────────────────────

async function main() {
  console.log("═══════════════════════════════════════════");
  console.log("   Finance Backend — Integration Tests");
  console.log("═══════════════════════════════════════════");

  // Login seed users
  const adminLogin = await req("POST", "/auth/login", { email: "admin@finance.dev", password: "password123" });
  const viewerLogin = await req("POST", "/auth/login", { email: "viewer@finance.dev", password: "password123" });
  const analystLogin = await req("POST", "/auth/login", { email: "analyst@finance.dev", password: "password123" });

  if (adminLogin.status !== 200) {
    console.error("\n❌  Cannot login as admin. Make sure the server is running and seeded first:");
    console.error("   npm run seed && npm start\n");
    process.exit(1);
  }

  const adminToken = adminLogin.body.data.token;
  const viewerToken = viewerLogin.body.data.token;
  const analystToken = analystLogin.body.data.token;

  // Run suites
  await testAuth();
  await testAdminFlow(adminToken);
  await testRecords(adminToken, viewerToken);
  await testDashboard(adminToken, viewerToken, analystToken);

  // ── Summary ────────────────────────────────────────────────────────────────
  const total = passed + failed;
  console.log("\n═══════════════════════════════════════════");
  console.log(`   Results: ${passed}/${total} passed, ${failed} failed`);
  console.log("═══════════════════════════════════════════\n");

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Test runner error:", err.message);
  process.exit(1);
});
