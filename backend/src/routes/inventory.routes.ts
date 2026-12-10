import { Router } from "express";
import * as controller from "../controllers/inventory.controller.js";
import { deleteHandler } from "../controllers/delete.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

router.get("/materials", authorize("admin", "manager", "inventory"), controller.listMaterials);
router.get("/materials/low-stock", authorize("admin", "manager", "inventory"), controller.lowStock);
router.get("/materials/:id", authorize("admin", "manager", "inventory"), controller.getMaterial);
router.post("/materials", authorize("admin", "manager", "inventory"), controller.createMaterial);
router.patch("/materials/:id", authorize("admin", "manager", "inventory"), controller.updateMaterial);

router.get("/suppliers", authorize("admin", "manager", "inventory"), controller.listSuppliers);
router.get("/suppliers/:id", authorize("admin", "manager", "inventory"), controller.getSupplier);
router.post("/suppliers", authorize("admin", "manager", "inventory"), controller.createSupplier);
router.patch("/suppliers/:id", authorize("admin", "manager", "inventory"), controller.updateSupplier);

router.get("/transactions", authorize("admin", "manager", "inventory"), controller.listTransactions);
router.post("/transactions", authorize("admin", "manager", "inventory"), controller.createTransaction);

router.delete("/materials/:id", authorize("admin", "manager", "inventory"), deleteHandler("material"));
router.delete("/suppliers/:id", authorize("admin", "manager", "inventory"), deleteHandler("supplier"));

export default router;