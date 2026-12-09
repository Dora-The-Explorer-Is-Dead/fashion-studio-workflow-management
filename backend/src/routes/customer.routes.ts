import { Router } from "express";

import {
  getCustomers,
  getCustomer,
  postCustomer,
  patchCustomer,
} from "../controllers/customer.controller.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getCustomers);
router.get("/:id", getCustomer);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postCustomer,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "sales"),
  patchCustomer,
);

export default router;