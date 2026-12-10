import { Router } from "express";
import * as controller from "../controllers/report.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);
router.use(authorize("admin", "manager", "accounts"));

router.get("/dashboard", controller.dashboard);
router.get("/financial-overview", controller.financialOverview);

router.get("/order-payments", controller.orderPayments);
router.get("/production-progress", controller.productionProgress);
router.get("/employee-work", controller.employeeWork);
router.get("/dress-material-costs", controller.dressMaterialCosts);
router.get("/dress-labour-costs", controller.dressLabourCosts);
router.get("/deliveries", controller.deliveryReport);

router.get("/payroll", controller.payrollReport);
router.get("/attendance", controller.attendanceReport);
router.get("/inventory", controller.inventoryReport);

export default router;