import type { Request, Response, NextFunction } from "express";
import * as service from "../services/delivery.service.js";
import {
  deliveryQuerySchema,
  createDeliverySchema,
  updateDeliverySchema,
  deliveryStatusSchema,
  deliveryIdParamSchema,
  deliveryItemParamSchema,
} from "../validators/delivery.validators.js";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await service.listDeliveries(deliveryQuerySchema.parse(req.query)) });
  } catch (error) {
    next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = deliveryIdParamSchema.parse(req.params);
    res.json({ data: await service.getDelivery(id) });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createDeliverySchema.parse(req.body);
    res.status(201).json({ data: await service.createDelivery(input) });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = deliveryIdParamSchema.parse(req.params);
    const input = updateDeliverySchema.parse(req.body);
    res.json({ data: await service.updateDelivery(id, input) });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = deliveryIdParamSchema.parse(req.params);
    const input = deliveryStatusSchema.parse(req.body);
    res.json({ data: await service.updateDeliveryStatus(id, input) });
  } catch (error) {
    next(error);
  }
}

export async function summary(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await service.getDeliverySummary() });
  } catch (error) {
    next(error);
  }
}

export async function removeItem(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, dressId } = deliveryItemParamSchema.parse(req.params);
    res.json({ data: await service.removeDeliveryItem(id, dressId) });
  } catch (error) {
    next(error);
  }
}
