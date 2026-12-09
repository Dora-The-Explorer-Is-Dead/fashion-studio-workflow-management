import type { RequestHandler } from "express";
import {
  collectionQuerySchema,
  createCollectionSchema,
  idParamSchema,
  updateCollectionSchema,
} from "../validators/catalogue.validators.js";
import * as service from "../services/collection.service.js";

export const getCollections: RequestHandler = async (req, res, next) => {
  try {
    const query = collectionQuerySchema.parse(req.query);
    const data = await service.listCollections(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getCollection: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getCollectionById(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postCollection: RequestHandler = async (req, res, next) => {
  try {
    const input = createCollectionSchema.parse(req.body);
    const data = await service.createCollection(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchCollection: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateCollectionSchema.parse(req.body);
    const data = await service.updateCollection(id, input);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};