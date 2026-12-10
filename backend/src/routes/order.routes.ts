import { Router } from "express";
import {
  getOrders,
  getOrder,
  postOrder,
  postCancelOrder,
  postConfirmOrder,
} from "../controllers/order.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getOrders);
router.get("/:id", getOrder);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postOrder,
);

router.post(
  "/:id/cancel",
  authorize("admin", "manager", "sales"),
  postCancelOrder,
);

router.post(
  "/:id/confirm",
  authorize("admin", "manager", "sales"),
  postConfirmOrder,
);

export default router;