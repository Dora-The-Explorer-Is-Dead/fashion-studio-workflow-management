import type { RequestHandler } from "express";
import {
  chartSizeParamSchema,
  createChartSizeSchema,
  createSizeChartSchema,
  idParamSchema,
  sizeChartQuerySchema,
  updateSizeChartSchema,
} from "../validators/catalogue.validators.js";
import * as service from "../services/size-chart.service.js";

export const getSizeCharts: RequestHandler = async (req, res, next) => {
  try {
    const query = sizeChartQuerySchema.parse(req.query);
    const data = await service.listSizeCharts(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getSizeChart: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getSizeChartById(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postSizeChart: RequestHandler = async (req, res, next) => {
  try {
    const input = createSizeChartSchema.parse(req.body);
    const data = await service.createSizeChart(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchSizeChart: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateSizeChartSchema.parse(req.body);
    const data = await service.setSizeChartActive(id, input.isActive);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postChartSize: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = createChartSizeSchema.parse(req.body);
    const data = await service.addSizeToChart(id, input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const putChartSize: RequestHandler = async (req, res, next) => {
  try {
    const { id, sizeId } = chartSizeParamSchema.parse(req.params);
    const input = createChartSizeSchema.parse(req.body);
    const data = await service.updateChartSize(id, sizeId, input);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
