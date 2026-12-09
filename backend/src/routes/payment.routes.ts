import { Router } from "express";
import {
  getPayments,
  postPayment,
} from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getPayments);

router.post(
  "/",
  authorize("admin", "manager", "sales", "accounts"),
  postPayment,
);

export default router;