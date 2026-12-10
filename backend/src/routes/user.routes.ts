import { Router } from "express";
import * as controller from "../controllers/user.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

/** Accounts and the audit trail: administrators only. */
const router = Router();

router.use(authenticate, authorize("admin"));

router.get("/audit-log", controller.getAuditLog);
router.get("/users", controller.getUsers);
router.get("/users/:id", controller.getUser);
router.post("/users", controller.postUser);
router.put("/users/:id", controller.putUser);

export default router;
