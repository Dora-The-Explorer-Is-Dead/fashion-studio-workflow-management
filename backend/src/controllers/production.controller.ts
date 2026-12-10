import type { RequestHandler } from "express";
import {
  assignmentQuerySchema,
  completeProductionStageSchema,
  createAssignmentSchema,
  createProductionStageSchema,
  dressIdParamSchema,
  productionStageIdParamSchema,
  scheduleDressStagesSchema,
  updateAssignmentStatusSchema,
  updateProductionStageSchema,
  updateProductionStageStatusSchema,
} from "../validators/production.validators.js";
import * as service from "../services/production.service.js";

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

export const getDressStage: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const data = await service.getDressStage(id);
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
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postCompleteProductionStage: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const input = completeProductionStageSchema.parse(req.body ?? {});
    const data = await service.completeProductionStage(id, input.resolvesStageId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getAssignments: RequestHandler = async (req, res, next) => {
  try {
    const filters = assignmentQuerySchema.parse(req.query);
    const data = await service.listAssignments(filters);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getAssignment: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const data = await service.getAssignment(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postAssignment: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const input = createAssignmentSchema.parse(req.body);
    const data = await service.createAssignment(id, input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchAssignmentStatus: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const { status } = updateAssignmentStatusSchema.parse(req.body);
    const data = await service.updateAssignmentStatus(id, status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postStartSession: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const data = await service.startWorkSession(id);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postEndSession: RequestHandler = async (req, res, next) => {
  try {
    const { id } = productionStageIdParamSchema.parse(req.params);
    const data = await service.endWorkSession(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
