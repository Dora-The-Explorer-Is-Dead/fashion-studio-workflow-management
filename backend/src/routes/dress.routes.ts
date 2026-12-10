import { Router } from "express";
import {
  getDresses,
  getDress,
  postDress,
  postDressMeasurement,
} from "../controllers/dress.controller.js";
import { removeDress } from "../controllers/delete.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import {
  getDressProduction,
  postDressStages,
  postStartDressProduction,
} from "../controllers/production.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getDresses);
router.get("/:id", getDress);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postDress,
);

router.post(
  "/:id/measurements",
  authorize("admin", "manager", "sales"),
  postDressMeasurement,
);

router.get("/:id/production", getDressProduction);

router.post(
  "/:id/production/stages",
  authorize("admin", "manager", "production"),
  postDressStages,
);

router.post(
  "/:id/start-production",
  authorize("admin", "manager", "production"),
  postStartDressProduction,
);

router.delete("/:id", authorize("admin", "manager", "sales"), removeDress);

export default router;