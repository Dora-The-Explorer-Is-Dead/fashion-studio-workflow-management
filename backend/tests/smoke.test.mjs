
import test from "node:test";
import assert from "node:assert/strict";

const API_URL = process.env.TEST_API_URL || "http://localhost:5000";

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD;

const credentialsConfigured = Boolean(ADMIN_EMAIL && ADMIN_PASSWORD);

let accessToken;

async function request(path, options = {}) {
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
}

async function authenticatedRequest(path, options = {}) {
  assert.ok(accessToken, "Admin login must succeed first");

  return request(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

// --------------------------------------------------
// 1. SERVER AND DATABASE
// --------------------------------------------------

test("API is running", async () => {
  const response = await request("/api/health");
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, "healthy");
});

test("PostgreSQL connection is available", async () => {
  const response = await request("/api/health/database");
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, "connected");
  assert.equal(body.data.database, "fashion_studio_dev");
});

// --------------------------------------------------
// 2. AUTHENTICATION
// --------------------------------------------------

test("Invalid login credentials are rejected", async () => {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "smoke-test-invalid@example.com",
      password: "DefinitelyNotTheCorrectPassword123!",
    }),
  });

  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test("Invalid login payload is rejected", async () => {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "not-an-email",
      password: "",
    }),
  });

  assert.equal(response.status, 400);
});

test(
  "Admin can log in and receive an access token",
  { skip: !credentialsConfigured },
  async () => {
    const response = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      }),
    });

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(typeof body.data.token, "string");
    assert.ok(body.data.token.length > 0);

    accessToken = body.data.token;
  },
);

test(
  "Authenticated user can access /api/auth/me",
  { skip: !credentialsConfigured },
  async () => {
    const response = await authenticatedRequest("/api/auth/me");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.user);
    assert.equal(body.data.user.role, "admin");
  },
);

// --------------------------------------------------
// 3. PROTECTED ROUTE SECURITY
// --------------------------------------------------

const protectedRoutes = [
  "/api/customers",
  "/api/wearers",
  "/api/collections",
  "/api/articles",
  "/api/size-charts",
  "/api/orders",
  "/api/dresses",
  "/api/payments",
  "/api/production/board",
  "/api/production/stages",
  "/api/employees",
  "/api/attendance",
  "/api/attendance/summary",
  "/api/inventory/materials",
  "/api/inventory/suppliers",
  "/api/inventory/transactions",
  "/api/payroll",
  "/api/payroll/summary",
  "/api/deliveries",
  "/api/deliveries/summary",
  "/api/reports/dashboard",
  "/api/reports/financial-overview",
];

for (const route of protectedRoutes) {
  test(`${route} rejects unauthenticated requests`, async () => {
    const response = await request(route);

    assert.equal(
      response.status,
      401,
      `${route} should require authentication`,
    );
  });
}

// --------------------------------------------------
// 4. AUTHENTICATED READ-ONLY API COVERAGE
// --------------------------------------------------

const readOnlyRoutes = [
  // Customers and wearers
  "/api/customers",
  "/api/wearers",

  // Catalogue
  "/api/collections",
  "/api/articles",
  "/api/size-charts",

  // Orders and dresses
  "/api/orders",
  "/api/dresses",
  "/api/payments",

  // Production
  "/api/production/board",
  "/api/production/stages",

  // Employees and attendance
  "/api/employees",
  "/api/attendance",
  "/api/attendance/summary",

  // Inventory
  "/api/inventory/materials",
  "/api/inventory/materials/low-stock",
  "/api/inventory/suppliers",
  "/api/inventory/transactions",

  // Payroll
  "/api/payroll",
  "/api/payroll/summary",

  // Delivery
  "/api/deliveries",
  "/api/deliveries/summary",

  // Reports
  "/api/reports/dashboard",
  "/api/reports/financial-overview",
  "/api/reports/order-payments",
  "/api/reports/production-progress",
  "/api/reports/employee-work",
  "/api/reports/dress-material-costs",
  "/api/reports/dress-labour-costs",
  "/api/reports/deliveries",
];

for (const route of readOnlyRoutes) {
  test(
    `${route} responds successfully for an authenticated admin`,
    {
      skip: !credentialsConfigured,
    },
    async () => {
      const response = await authenticatedRequest(route);

      const responseText = await response.text();

      assert.equal(
        response.status,
        200,
        `${route} returned ${response.status}: ${responseText}`,
      );

      assert.doesNotThrow(
        () => JSON.parse(responseText),
        `${route} should return valid JSON`,
      );
    },
  );
}

// --------------------------------------------------
// 5. INVALID WRITE REQUESTS
// These should fail validation before database writes.
// --------------------------------------------------

const invalidWriteRequests = [
  {
    name: "Customer creation rejects missing required fields",
    path: "/api/customers",
    body: {},
  },
  {
    name: "Wearer creation rejects missing required fields",
    path: "/api/wearers",
    body: {},
  },
  {
    name: "Collection creation rejects missing collection name",
    path: "/api/collections",
    body: {},
  },
  {
    name: "Article creation rejects missing required fields",
    path: "/api/articles",
    body: {},
  },
  {
    name: "Size chart creation rejects missing chart name",
    path: "/api/size-charts",
    body: {},
  },
  {
    name: "Order creation rejects missing customer ID",
    path: "/api/orders",
    body: {},
  },
  {
    name: "Dress creation rejects invalid sizing details",
    path: "/api/dresses",
    body: {},
  },
  {
    name: "Payment creation rejects invalid amount and method",
    path: "/api/payments",
    body: {},
  },
  {
    name: "Production stage creation rejects missing stage name",
    path: "/api/production/stages",
    body: {},
  },
  {
    name: "Employee creation rejects invalid compensation details",
    path: "/api/employees",
    body: {},
  },
  {
    name: "Attendance creation rejects missing employee ID",
    path: "/api/attendance",
    body: {},
  },
  {
    name: "Material creation rejects missing required fields",
    path: "/api/inventory/materials",
    body: {},
  },
  {
    name: "Supplier creation rejects missing supplier name",
    path: "/api/inventory/suppliers",
    body: {},
  },
  {
    name: "Inventory transaction rejects missing required fields",
    path: "/api/inventory/transactions",
    body: {},
  },
  {
    name: "Payroll generation rejects invalid period",
    path: "/api/payroll/generate",
    body: {},
  },
  {
    name: "Delivery creation rejects missing required fields",
    path: "/api/deliveries",
    body: {},
  },
];

for (const scenario of invalidWriteRequests) {
  test(
    scenario.name,
    {
      skip: !credentialsConfigured,
    },
    async () => {
      const response = await authenticatedRequest(scenario.path, {
        method: "POST",
        body: JSON.stringify(scenario.body),
      });

      const responseText = await response.text();

      assert.equal(
        response.status,
        400,
        `Expected validation failure, got ${response.status}: ${responseText}`,
      );
    },
  );
}
