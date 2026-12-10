import type { RequestHandler } from "express";
import {
  articleQuerySchema,
  createArticleSchema,
  idParamSchema,
  updateArticleSchema,
} from "../validators/catalogue.validators.js";
import * as service from "../services/article.service.js";

export const getArticles: RequestHandler = async (req, res, next) => {
  try {
    const query = articleQuerySchema.parse(req.query);
    const data = await service.listArticles(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getArticle: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = await service.getArticleById(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postArticle: RequestHandler = async (req, res, next) => {
  try {
    const input = createArticleSchema.parse(req.body);
    const data = await service.createArticle(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchArticle: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateArticleSchema.parse(req.body);
    const data = await service.updateArticle(id, input);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};