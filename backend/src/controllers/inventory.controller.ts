import type { Request, Response, NextFunction } from "express";
import * as inventoryService from "../services/inventory.service.js";
import {
  createMaterialSchema,
  updateMaterialSchema,
  materialQuerySchema,
  createSupplierSchema,
  updateSupplierSchema,
  supplierQuerySchema,
  inventoryQuerySchema,
  createInventoryTransactionSchema,
  idParamSchema,
} from "../validators/inventory.validators.js";

export async function listMaterials(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = materialQuerySchema.parse(req.query);
    res.json({ data: await inventoryService.listMaterials(filters) });
  } catch (error) {
    next(error);
  }
}

export async function getMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = idParamSchema.parse(req.params);
    res.json({ data: await inventoryService.getMaterial(id) });
  } catch (error) {
    next(error);
  }
}

export async function createMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createMaterialSchema.parse(req.body);
    res.status(201).json({ data: await inventoryService.createMaterial(input) });
  } catch (error) {
    next(error);
  }
}

export async function updateMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateMaterialSchema.parse(req.body);
    res.json({ data: await inventoryService.updateMaterial(id, input) });
  } catch (error) {
    next(error);
  }
}

export async function listSuppliers(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = supplierQuerySchema.parse(req.query);
    res.json({ data: await inventoryService.listSuppliers(filters) });
  } catch (error) {
    next(error);
  }
}

export async function getSupplier(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = idParamSchema.parse(req.params);
    res.json({ data: await inventoryService.getSupplier(id) });
  } catch (error) {
    next(error);
  }
}

export async function createSupplier(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createSupplierSchema.parse(req.body);
    res.status(201).json({ data: await inventoryService.createSupplier(input) });
  } catch (error) {
    next(error);
  }
}

export async function updateSupplier(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateSupplierSchema.parse(req.body);
    res.json({ data: await inventoryService.updateSupplier(id, input) });
  } catch (error) {
    next(error);
  }
}

export async function listTransactions(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = inventoryQuerySchema.parse(req.query);
    res.json({ data: await inventoryService.listInventoryTransactions(filters) });
  } catch (error) {
    next(error);
  }
}

export async function createTransaction(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createInventoryTransactionSchema.parse(req.body);
    const data = await inventoryService.createInventoryTransaction(input);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function lowStock(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await inventoryService.getLowStockMaterials() });
  } catch (error) {
    next(error);
  }
}