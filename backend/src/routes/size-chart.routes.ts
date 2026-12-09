import { Router } from "express";
import {
  getSizeCharts,
  getSizeChart,
  postSizeChart,
  patchSizeChart,
  postChartSize,
} from "../controllers/size-chart.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getSizeCharts);
router.get("/:id", getSizeChart);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postSizeChart,
);

router.patch(
  "/:id",
  authorize("admin", "manager"),
  patchSizeChart,
);

router.post(
  "/:id/sizes",
  authorize("admin", "manager", "sales"),
  postChartSize,
);

export default router;