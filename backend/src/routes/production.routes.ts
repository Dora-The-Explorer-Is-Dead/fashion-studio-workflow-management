import { Router } from "express";
import {
  getProductionBoard,
  getProductionStages,
  patchProductionStage,
  patchProductionStageStatus,
  postProductionStage,
  postResolveProductionStage,
} from "../controllers/production.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/board", getProductionBoard);

router.get("/stages", getProductionStages);

router.post(
  "/stages",
  authorize("admin", "manager"),
  postProductionStage,
);

router.patch(
  "/stages/:id",
  authorize("admin", "manager"),
  patchProductionStage,
);

router.patch(
  "/stages/:id/status",
  authorize("admin", "manager", "production"),
  patchProductionStageStatus,
);

router.post(
  "/stages/:id/resolve",
  authorize("admin", "manager", "production"),
  postResolveProductionStage,
);

export default router;