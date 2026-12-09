import { Router } from "express";

import {
  getWearers,
  getWearer,
  postWearer,
  patchWearer,
  getWearerMeasurements,
  postWearerMeasurement,
} from "../controllers/wearer.controller.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getWearers);
router.get("/:id", getWearer);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postWearer,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "sales"),
  patchWearer,
);

router.get(
  "/:id/measurements",
  authorize("admin", "manager", "sales", "production"),
  getWearerMeasurements,
);

router.post(
  "/:id/measurements",
  authorize("admin", "manager", "sales"),
  postWearerMeasurement,
);

export default router;