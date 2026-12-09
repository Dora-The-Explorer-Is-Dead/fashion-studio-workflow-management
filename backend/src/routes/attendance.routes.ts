import { Router } from "express";
import {
  getAttendance,
  getAttendanceSummary,
  patchAttendanceCheckOut,
  postAttendance,
} from "../controllers/attendance.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getAttendance);
router.get("/summary", getAttendanceSummary);

router.post(
  "/",
  authorize("admin", "manager", "production"),
  postAttendance,
);

router.patch(
  "/:id/check-out",
  authorize("admin", "manager", "production"),
  patchAttendanceCheckOut,
);

export default router;