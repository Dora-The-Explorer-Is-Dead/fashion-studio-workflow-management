import { Router } from "express";
import {
  getCollections,
  getCollection,
  postCollection,
  patchCollection,
} from "../controllers/collection.controller.js";
import { deleteHandler } from "../controllers/delete.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getCollections);
router.get("/:id", getCollection);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postCollection,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "sales"),
  patchCollection,
);

router.delete("/:id", authorize("admin", "manager", "sales"), deleteHandler("collection"));

export default router;