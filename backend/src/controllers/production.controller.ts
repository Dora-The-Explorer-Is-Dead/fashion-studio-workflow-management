import type { RequestHandler } from "express";
import {
  confirmOrderParamSchema,
  createProductionStageSchema,
  dressIdParamSchema,
  productionStageIdParamSchema,
  resolveProductionStageSchema,
  scheduleDressStagesSchema,
  updateProductionStageSchema,
  updateProductionStageStatusSchema,
} from "../validators/production.validators.js";
import * as service from "../services/production.service.js";

export const confirmOrder: RequestHandler = async (req, res, next) => {
  try {
    const { id } = confirmOrderParamSchema.parse(req.params);
    const data = await service.confirmOrder(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getProductionStages: RequestHandler = async (_req, res, next) => {
  try {
    const data = await service.listProductionStages();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postProductionStage: RequestHandler = async (req, res, next) => {
  try {
    const input = createProductionStageSchema.parse(req.body);
    const data = await service.createProductionStage(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchProductionStage: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const input = updateProductionStageSchema.parse(req.body);
    const data = await service.updateProductionStage(id, input);

    if (!data) {
      res.status(404).json({ success: false, message: "Production stage not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getProductionBoard: RequestHandler = async (_req, res, next) => {
  try {
    const data = await service.getProductionBoard();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getDressProduction: RequestHandler = async (req, res, next) => {
  try {
    const { id } = dressIdParamSchema.parse(req.params);
    const data = await service.getDressProduction(id);

    if (!data) {
      res.status(404).json({ success: false, message: "Dress not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postDressStages: RequestHandler = async (req, res, next) => {
  try {
    const { id } = dressIdParamSchema.parse(req.params);
    const input = scheduleDressStagesSchema.parse(req.body);
    const data = await service.scheduleDressStages(id, input.stages);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postStartDressProduction: RequestHandler = async (req, res, next) => {
  try {
    const { id } = dressIdParamSchema.parse(req.params);
    const data = await service.startDressProduction(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchProductionStageStatus: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const input = updateProductionStageStatusSchema.parse(req.body);
    const data = await service.updateProductionStageStatus(
      id,
      input.status,
      input.notes,
    );

    if (!data) {
      res.status(404).json({ success: false, message: "Scheduled production stage not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postResolveProductionStage: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const input = resolveProductionStageSchema.parse(req.body);
    const data = await service.resolveFailedStage(id, input.resolvingStageId);

    if (!data) {
      res.status(404).json({ success: false, message: "Scheduled production stage not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};