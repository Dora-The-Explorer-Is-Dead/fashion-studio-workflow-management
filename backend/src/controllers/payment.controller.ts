import type { RequestHandler } from "express";
import {
  createPaymentSchema,
  paymentQuerySchema,
} from "../validators/order.validators.js";
import * as service from "../services/payment.service.js";

export const getPayments: RequestHandler = async (req, res, next) => {
  try {
    const query = paymentQuerySchema.parse(req.query);
    const data = await service.listPayments(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postPayment: RequestHandler = async (req, res, next) => {
  try {
    const input = createPaymentSchema.parse(req.body);
    const data = await service.createPayment(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};