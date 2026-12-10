import type { RequestHandler } from "express";

import {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
} from "../services/customer.service.js";

import {
  customerIdSchema,
  customerQuerySchema,
  createCustomerSchema,
  updateCustomerSchema,
} from "../validators/customer.validators.js";

function sendValidationError(res: Parameters<RequestHandler>[1], error: {
  issues: { path: PropertyKey[]; message: string }[];
}) {
  res.status(400).json({
    success: false,
    message: "Validation failed.",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

export const getCustomers: RequestHandler = async (req, res, next) => {
  const parsed = customerQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const customers = await listCustomers(parsed.data);

    res.status(200).json({
      success: true,
      data: { customers },
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomer: RequestHandler = async (req, res, next) => {
  const parsed = customerIdSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid customer ID.",
    });
    return;
  }

  try {
    const customer = await getCustomerById(parsed.data);

    res.status(200).json({
      success: true,
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

export const postCustomer: RequestHandler = async (req, res, next) => {
  const parsed = createCustomerSchema.safeParse(req.body);

  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const customer = await createCustomer(parsed.data);

    res.status(201).json({
      success: true,
      message: "Customer created successfully.",
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

export const patchCustomer: RequestHandler = async (req, res, next) => {
  const id = customerIdSchema.safeParse(req.params.id);
  const body = updateCustomerSchema.safeParse(req.body);

  if (!id.success || !body.success) {
    if (!body.success) {
      sendValidationError(res, body.error);
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }
    return;
  }

  try {
    const customer = await updateCustomer(id.data, body.data);

    res.status(200).json({
      success: true,
      message: "Customer updated successfully.",
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};