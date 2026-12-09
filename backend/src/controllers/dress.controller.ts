import type { RequestHandler } from "express";
import {
  createDressMeasurementSchema,
  createDressSchema,
  dressQuerySchema,
  idParamSchema,
} from "../validators/order.validators.js";
import * as service from "../services/dress.service.js";

export const getDresses: RequestHandler = async (req, res, next) => {
  try {
    const query = dressQuerySchema.parse(req.query);
    const data = await service.listDresses(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getDress: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getDressById(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postDress: RequestHandler = async (req, res, next) => {
  try {
    const input = createDressSchema.parse(req.body);
    const data = await service.createDress(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postDressMeasurement: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = createDressMeasurementSchema.parse(req.body);
    const data = await service.createDressMeasurement(id, input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};