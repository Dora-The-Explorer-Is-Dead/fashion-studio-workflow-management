import { Router } from "express";
import {
  getEmployee,
  getEmployeeCompensation,
  getEmployees,
  patchEmployee,
  postEmployee,
  postEmployeeCompensation,
} from "../controllers/employee.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getEmployees);
router.get("/:id", getEmployee);

router.post(
  "/",
  authorize("admin", "manager"),
  postEmployee,
);

router.patch(
  "/:id",
  authorize("admin", "manager"),
  patchEmployee,
);

router.get(
  "/:id/compensation",
  authorize("admin", "manager", "accounts"),
  getEmployeeCompensation,
);

router.post(
  "/:id/compensation",
  authorize("admin", "manager", "accounts"),
  postEmployeeCompensation,
);

export default router;