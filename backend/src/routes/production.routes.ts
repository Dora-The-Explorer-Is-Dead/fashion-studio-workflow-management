import { Router } from "express";
import * as controller from "../controllers/production.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();
const planners = authorize("admin", "manager");
const floor = authorize("admin", "manager", "production");
const payViewers = authorize("admin", "manager", "production", "accounts");

router.use(authenticate);

router.get("/board", controller.getProductionBoard);

// Stage catalogue (production_stage)
router.get("/stages", controller.getProductionStages);
router.post("/stages", planners, controller.postProductionStage);
router.patch("/stages/:id", planners, controller.patchProductionStage);

// One stage of one dress (dress_production_stage)
router.get("/dress-stages/:id", payViewers, controller.getDressStage);
router.patch("/dress-stages/:id/status", floor, controller.patchProductionStageStatus);
router.post("/dress-stages/:id/complete", floor, controller.postCompleteProductionStage);
router.post("/dress-stages/:id/assignments", floor, controller.postAssignment);

// Assignments and their work sessions
router.get("/assignments", payViewers, controller.getAssignments);
router.get("/assignments/:id", payViewers, controller.getAssignment);
router.patch("/assignments/:id/status", floor, controller.patchAssignmentStatus);
router.post("/assignments/:id/sessions", floor, controller.postStartSession);
router.post("/assignments/:id/sessions/end", floor, controller.postEndSession);

export default router;
