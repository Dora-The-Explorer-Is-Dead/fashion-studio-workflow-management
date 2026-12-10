import type { RequestHandler } from "express";
import { z } from "zod";
import { deleteDress } from "../services/dress.service.js";
import { deleteRecord, type DeletableRecord } from "../services/delete.service.js";

const idSchema = z.coerce.number().int().positive();

/** DELETE handler for a simple record. `param` is the route parameter to use. */
export const deleteHandler =
  (record: DeletableRecord, param = "id"): RequestHandler =>
  async (req, res, next) => {
    try {
      await deleteRecord(record, idSchema.parse(req.params[param]));
      res.json({ success: true, data: null });
    } catch (error) {
      next(error);
    }
  };

export const removeDress: RequestHandler = async (req, res, next) => {
  try {
    await deleteDress(idSchema.parse(req.params.id));
    res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
};
