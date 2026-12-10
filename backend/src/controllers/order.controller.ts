import type { RequestHandler } from "express";
import {
  createOrderSchema,
  idParamSchema,
  orderQuerySchema,
  cancelOrderSchema,
} from "../validators/order.validators.js";
import * as service from "../services/order.service.js";

export const getOrders: RequestHandler = async (req, res, next) => {
  try {
    const query = orderQuerySchema.parse(req.query);
    const data = await service.listOrders(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getOrder: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getOrderById(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postOrder: RequestHandler = async (req, res, next) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const data = await service.createOrder(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postConfirmOrder: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.confirmOrder(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postCancelOrder: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const { reason } = cancelOrderSchema.parse(req.body);
    const data = await service.cancelOrder(id, reason);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
