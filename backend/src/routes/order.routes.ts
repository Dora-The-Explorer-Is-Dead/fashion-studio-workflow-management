import { Router } from "express";
import {
  getOrders,
  getOrder,
  postOrder,
  patchOrderStatus,
} from "../controllers/order.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { confirmOrder } from "../controllers/production.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getOrders);
router.get("/:id", getOrder);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postOrder,
);

router.patch(
  "/:id/status",
  authorize("admin", "manager", "sales"),
  patchOrderStatus,
);

router.post(
  "/:id/confirm",
  authorize("admin", "manager", "sales"),
  confirmOrder,
);

export default router;