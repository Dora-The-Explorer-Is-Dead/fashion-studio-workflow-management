/**
 * Follows one order from creation to delivery through the API, checking that
 * PostgreSQL's procedures, triggers and views are what drive it.
 *
 * It WRITES records, so run it against a development database:
 *   TEST_ADMIN_EMAIL=... TEST_ADMIN_PASSWORD=... npm run test:workflow
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";

const API_URL = process.env.TEST_API_URL || "http://localhost:5000";
const unique = Date.now().toString(36);
const state = {};
let token;

async function call(method, path, body) {
  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  return { status: response.status, ...(await response.json()) };
}

async function ok(method, path, body) {
  const result = await call(method, path, body);
  assert.ok(result.status < 300, `${method} ${path} -> ${result.status}: ${result.message}`);
  return result;
}

async function refused(method, path, body, status, pattern) {
  const result = await call(method, path, body);
  assert.equal(result.status, status, `${method} ${path}: ${result.message}`);
  assert.match(result.message, pattern);
}

/** Assign, work and finish one stage that is already in progress. */
async function doWork(stageId, employeeId, agreedPiecePayment = null) {
  const { data } = await ok("POST", `/production/dress-stages/${stageId}/assignments`, { employeeId, agreedPiecePayment });
  await ok("POST", `/production/assignments/${data.assignmentId}/sessions`);
  await refused("PATCH", `/production/assignments/${data.assignmentId}/status`, { status: "completed" }, 409, /Close all work sessions/);
  await ok("POST", `/production/assignments/${data.assignmentId}/sessions/end`);
  await ok("PATCH", `/production/assignments/${data.assignmentId}/status`, { status: "completed" });
}

async function scheduleQc() {
  const { data } = await ok("POST", `/dresses/${state.dressId}/production/stages`, { stages: [{ stageId: state.qcStage }] });
  await ok("PATCH", `/production/dress-stages/${data[0].dressStageId}/status`, { status: "in_progress" });
  return data[0].dressStageId;
}

before(async () => {
  const { TEST_ADMIN_EMAIL: email, TEST_ADMIN_PASSWORD: password } = process.env;
  assert.ok(email && password, "Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD");
  token = (await ok("POST", "/auth/login", { email, password })).data.token;
});

test("customer, wearer, catalogue and staff", async () => {
  state.customerId = (await ok("POST", "/customers", { fullName: `Test Customer ${unique}`, phone: "0300" })).data.customer.customerId;
  state.wearerId = (await ok("POST", "/wearers", { fullName: `Test Wearer ${unique}` })).data.wearer.wearerId;
  state.measurementId = (await ok("POST", `/wearers/${state.wearerId}/measurements`, { chest: 36 })).data.measurement.measurementId;

  state.chartId = (await ok("POST", "/size-charts", { chartName: `Chart ${unique}` })).data.sizeChartId;
  const size = (await ok("POST", `/size-charts/${state.chartId}/sizes`, { sizeLabel: "M", measurements: {} })).data;
  state.sizeId = size.sizeChartSizeId;
  await refused("POST", `/size-charts/${state.chartId}/sizes`, { sizeLabel: "M", measurements: {} }, 409, /already has that size/);

  state.tailor = (await ok("POST", "/employees", { fullName: "Test Tailor", jobTitle: "Tailor", compensationType: "piece_rate" })).data.employeeId;
  state.checker = (await ok("POST", "/employees", { fullName: "Test QC", jobTitle: "QC", compensationType: "wage", weeklyWage: 9000, hireDate: "2026-01-01" })).data.employeeId;
});

test("sp_confirm_order copies the size chart and locks the measurements", async () => {
  state.orderId = (await ok("POST", "/orders", { customerId: state.customerId, requiredDate: "2030-01-31" })).data.orderId;
  await refused("POST", `/orders/${state.orderId}/confirm`, undefined, 409, /without dresses/);

  const dress = { orderId: state.orderId, wearerId: state.wearerId, agreedPrice: 50000 };
  state.dressId = (await ok("POST", "/dresses", { ...dress, dressName: "Standard", sizingType: "standard", sizeChartSizeId: state.sizeId })).data.dressId;
  const custom = (await ok("POST", "/dresses", { ...dress, dressName: "Custom", sizingType: "custom", measurementId: state.measurementId, garmentMeasurements: { chest: 38 } })).data.dressId;
  await ok("DELETE", `/dresses/${custom}`);

  await refused("POST", `/orders/${state.orderId}/confirm`, undefined, 409, /Size chart measurements are missing/);
  await ok("PUT", `/size-charts/${state.chartId}/sizes/${state.sizeId}`, { sizeLabel: "M", measurements: { chest: 36.5 } });

  const confirmed = await ok("POST", `/orders/${state.orderId}/confirm`);
  assert.equal(confirmed.data.orderStatus, "confirmed");
  assert.equal(confirmed.data.requiredDate, "2030-01-31");
  assert.match(confirmed.notices[0].message, /confirmed successfully/);

  const { data } = await ok("GET", `/dresses/${state.dressId}`);
  assert.deepEqual(data.garmentMeasurement.measurements, { chest: 36.5 });
  await refused("DELETE", `/dresses/${state.dressId}`, undefined, 409, /cannot be modified after order confirmation/);
});

test("v_order_payment_summary supplies the balance", async () => {
  await ok("POST", "/payments", { orderId: state.orderId, amount: 20000.5, paymentMethod: "cash" });
  const { data } = await ok("GET", `/orders/${state.orderId}`);
  assert.equal(data.outstandingBalance, 29999.5);
  assert.equal(data.paymentStatus, "partially_paid");
});

test("stock is tracked and warned about by the database", async () => {
  const material = (await ok("POST", "/inventory/materials", { materialName: "Silk", materialCode: `T-${unique}`, category: "Fabric", unitOfMeasure: "metre", reorderLevel: 5 })).data.materialId;
  const move = (transactionType, quantity, extra) => ["POST", "/inventory/transactions", { materialId: material, transactionType, quantity, ...extra }];

  await ok(...move("opening_stock", 8, { unitCost: 100 }));
  await refused(...move("consumption", 9, { dressId: state.dressId }), 409, /Insufficient stock/);
  const used = await ok(...move("consumption", 4, { dressId: state.dressId, unitCost: 100 }));
  assert.ok(used.notices.some((n) => n.severity === "WARNING" && /reorder threshold/.test(n.message)));
  assert.equal((await ok("GET", `/inventory/materials/${material}`)).data.stockStatus, "low_stock");
  await refused("DELETE", `/inventory/materials/${material}`, undefined, 409, /still used by/);
});

test("production, two failed inspections and automatic completion", async () => {
  const catalogue = (await ok("GET", "/production/stages")).data;
  state.qcStage = catalogue.find((s) => s.stageName === "Quality Control").stageId;
  const stitching = catalogue.find((s) => s.stageName === "Stitching").stageId;

  await refused("POST", `/dresses/${state.dressId}/start-production`, undefined, 409, /No pending production stages/);
  const stage = (await ok("POST", `/dresses/${state.dressId}/production/stages`, { stages: [{ stageId: stitching, dueAt: "2030-01-10T18:00:00+05:00" }] })).data[0].dressStageId;
  await ok("POST", `/dresses/${state.dressId}/start-production`);
  await ok("PATCH", `/production/dress-stages/${stage}/status`, { status: "in_progress" });

  await refused("POST", `/production/dress-stages/${stage}/assignments`, { employeeId: state.tailor }, 400, /Piece-rate work/);
  await doWork(stage, state.tailor, 2500);

  // QC is scheduled before stitching is finished, so the dress stays open.
  const attempts = [await scheduleQc()];
  await ok("POST", `/production/dress-stages/${stage}/complete`, {});

  for (const n of [0, 1]) {
    await doWork(attempts[n], state.checker);
    await ok("PATCH", `/production/dress-stages/${attempts[n]}/status`, { status: "failed", notes: `Fault ${n + 1}` });
    attempts.push(await scheduleQc());
  }

  const last = (await ok("GET", `/production/dress-stages/${attempts[2]}`)).data;
  assert.equal(last.resolvesStageId, attempts[1]);
  await ok("POST", `/production/dress-stages/${attempts[2]}/complete`, { resolvesStageId: last.resolvesStageId });

  const order = (await ok("GET", `/orders/${state.orderId}`)).data;
  assert.equal(order.dresses[0].dressStatus, "completed");
  assert.equal(order.orderStatus, "completed");
});

test("delivery transitions follow the trigger", async () => {
  const { data } = await ok("POST", "/deliveries", { orderId: state.orderId, deliveryMethod: "domestic", recipientName: "Test", deliveryAddress: "Karachi", deliveryCharge: 500, dressIds: [state.dressId] });
  const status = `/deliveries/${data.deliveryId}/status`;
  await refused("PATCH", status, { status: "delivered" }, 409, /Invalid delivery transition/);
  await ok("PATCH", status, { status: "ready" });
  await refused("PATCH", status, { status: "dispatched" }, 409, /Courier name, tracking number/);
  await ok("PATCH", status, { status: "dispatched", courierName: "TCS", trackingNumber: "T1", courierCost: 300 });
  const done = (await ok("PATCH", status, { status: "delivered" })).data;
  assert.equal(done.deliveryMargin, 200);
  assert.ok(done.deliveredAt);
});

test("payroll runs through its procedures", async () => {
  const period = { employeeId: state.checker, periodStart: "2026-03-02", periodEnd: "2026-03-08" };
  const { data } = await ok("POST", "/payroll/generate", { ...period, deductions: 500 });
  assert.equal(data.netPayable, 8500);
  await refused("POST", "/payroll/generate", period, 409, /overlapping payroll/);
  await refused("PATCH", `/payroll/${data.payrollId}/status`, { status: "paid" }, 409, /Invalid payroll transition/);
  await refused("PATCH", `/payroll/${data.payrollId}/status`, { status: "cancelled" }, 409, /requires a reason/);
  await ok("PATCH", `/payroll/${data.payrollId}/status`, { status: "approved" });
  assert.equal((await ok("PATCH", `/payroll/${data.payrollId}/status`, { status: "paid" })).data.payrollStatus, "paid");
});

test("sp_cancel_order needs a reason and cascades", async () => {
  const id = (await ok("POST", "/orders", { customerId: state.customerId })).data.orderId;
  await ok("POST", "/dresses", { orderId: id, wearerId: state.wearerId, agreedPrice: 1, dressName: "X", sizingType: "custom" });
  await refused("POST", `/orders/${id}/cancel`, { reason: " " }, 409, /reason is required/);
  const { data } = await ok("POST", `/orders/${id}/cancel`, { reason: "Changed mind" });
  assert.equal(data.orderStatus, "cancelled");
  assert.equal(data.dresses[0].dressStatus, "cancelled");
});

test("audit triggers know which user made the change", async () => {
  const me = (await ok("GET", "/auth/me")).data.user;
  const { data } = await ok("GET", "/admin/audit-log?tableName=customer_order&limit=3");
  assert.ok(data.every((row) => row.userId === me.userId && row.userName === me.fullName));
});

test("accounts: role limits apply and passwords are never returned", async () => {
  const account = { fullName: "Temp Sales", email: `sales-${unique}@studio.test`, role: "sales", password: "Temp-pass-123" };
  const { data } = await ok("POST", "/admin/users", account);
  assert.equal(data.passwordHash, undefined);

  const admin = token;
  token = (await ok("POST", "/auth/login", account)).data.token;
  for (const path of ["/admin/users", "/admin/audit-log", "/payroll", `/employees/${state.checker}/compensation`]) {
    assert.equal((await call("GET", path)).status, 403, path);
  }
  token = admin;
  await ok("PUT", `/admin/users/${data.userId}`, { ...account, password: null, isActive: false });
});
