import { Router } from "express";
import * as controller from "../controllers/delivery.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", authorize("admin", "manager", "sales"), controller.list);
router.get("/summary", authorize("admin", "manager", "sales"), controller.summary);
router.get("/:id", authorize("admin", "manager", "sales"), controller.get);

router.post("/", authorize("admin", "manager", "sales"), controller.create);
router.patch("/:id", authorize("admin", "manager", "sales"), controller.update);
router.patch("/:id/status", authorize("admin", "manager", "sales"), controller.updateStatus);

router.delete("/:id/items/:dressId", authorize("admin", "manager", "sales"), controller.removeItem);

export default router;