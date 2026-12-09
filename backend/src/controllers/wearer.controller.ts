import type { RequestHandler } from "express";

import {
  listWearers,
  getWearerById,
  createWearer,
  updateWearer,
  listMeasurements,
  createMeasurement,
} from "../services/wearer.service.js";

import {
  wearerIdSchema,
  wearerQuerySchema,
  createWearerSchema,
  updateWearerSchema,
  createMeasurementSchema,
} from "../validators/wearer.validators.js";

function sendValidationError(
  res: Parameters<RequestHandler>[1],
  error: { issues: { path: PropertyKey[]; message: string }[] },
) {
  res.status(400).json({
    success: false,
    message: "Validation failed.",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

export const getWearers: RequestHandler = async (req, res, next) => {
  const parsed = wearerQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const wearers = await listWearers(parsed.data);

    res.status(200).json({
      success: true,
      data: { wearers },
    });
  } catch (error) {
    next(error);
  }
};

export const getWearer: RequestHandler = async (req, res, next) => {
  const parsed = wearerIdSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid wearer ID.",
    });
    return;
  }

  try {
    const wearer = await getWearerById(parsed.data);

    res.status(200).json({
      success: true,
      data: { wearer },
    });
  } catch (error) {
    next(error);
  }
};

export const postWearer: RequestHandler = async (req, res, next) => {
  const parsed = createWearerSchema.safeParse(req.body);

  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const wearer = await createWearer(parsed.data);

    res.status(201).json({
      success: true,
      message: "Wearer created successfully.",
      data: { wearer },
    });
  } catch (error) {
    next(error);
  }
};

export const patchWearer: RequestHandler = async (req, res, next) => {
  const id = wearerIdSchema.safeParse(req.params.id);
  const body = updateWearerSchema.safeParse(req.body);

  if (!id.success || !body.success) {
    if (!body.success) {
      sendValidationError(res, body.error);
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid wearer ID.",
      });
    }
    return;
  }

  try {
    const wearer = await updateWearer(id.data, body.data);

    res.status(200).json({
      success: true,
      message: "Wearer updated successfully.",
      data: { wearer },
    });
  } catch (error) {
    next(error);
  }
};

export const getWearerMeasurements: RequestHandler = async (
  req,
  res,
  next,
) => {
  const id = wearerIdSchema.safeParse(req.params.id);

  if (!id.success) {
    res.status(400).json({
      success: false,
      message: "Invalid wearer ID.",
    });
    return;
  }

  try {
    const measurements = await listMeasurements(id.data);

    res.status(200).json({
      success: true,
      data: { measurements },
    });
  } catch (error) {
    next(error);
  }
};

export const postWearerMeasurement: RequestHandler = async (
  req,
  res,
  next,
) => {
  const id = wearerIdSchema.safeParse(req.params.id);
  const body = createMeasurementSchema.safeParse(req.body);

  if (!id.success || !body.success) {
    if (!body.success) {
      sendValidationError(res, body.error);
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid wearer ID.",
      });
    }
    return;
  }

  try {
    const measurement = await createMeasurement(id.data, body.data);

    res.status(201).json({
      success: true,
      message: "Measurement recorded successfully.",
      data: { measurement },
    });
  } catch (error) {
    next(error);
  }
};