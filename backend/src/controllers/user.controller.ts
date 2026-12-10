import type { RequestHandler } from "express";
import * as service from "../services/user.service.js";
import { idParamSchema } from "../validators/order.validators.js";
import {
  auditQuerySchema,
  createUserSchema,
  updateUserSchema,
} from "../validators/user.validators.js";

export const getUsers: RequestHandler = async (_req, res, next) => {
  try {
    const data = await service.listUsers();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getUser: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getUser(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postUser: RequestHandler = async (req, res, next) => {
  try {
    const input = createUserSchema.parse(req.body);
    const data = await service.createUser(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const putUser: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateUserSchema.parse(req.body);
    const data = await service.updateUser(id, input, req.user!.userId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getAuditLog: RequestHandler = async (req, res, next) => {
  try {
    const query = auditQuerySchema.parse(req.query);
    const data = await service.listAuditLog(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
