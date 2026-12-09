import { Router } from "express";
import {
  getArticles,
  getArticle,
  postArticle,
  patchArticle,
} from "../controllers/article.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/", getArticles);
router.get("/:id", getArticle);

router.post(
  "/",
  authorize("admin", "manager", "sales"),
  postArticle,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "sales"),
  patchArticle,
);

export default router;