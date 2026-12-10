import { Router } from "express";
import * as controller from "../controllers/payroll.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", authorize("admin", "manager", "accounts"), controller.listPayroll);
router.get("/summary", authorize("admin", "manager", "accounts"), controller.payrollSummary);
router.get("/:id", authorize("admin", "manager", "accounts"), controller.getPayroll);

router.post(
  "/generate",
  authorize("admin", "manager", "accounts"),
  controller.generatePayroll,
);

router.post(
  "/generate-all",
  authorize("admin", "manager", "accounts"),
  controller.generateAllPayroll,
);

router.patch(
  "/:id/status",
  authorize("admin", "manager", "accounts"),
  controller.updatePayrollStatus,
);

export default router;