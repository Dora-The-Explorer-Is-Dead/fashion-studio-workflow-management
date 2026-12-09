import type { Request, Response, NextFunction } from "express";
import * as payrollService from "../services/payroll.service.js";
import {
  payrollQuerySchema,
  generatePayrollSchema,
  generateAllPayrollSchema,
  payrollStatusSchema,
  payrollIdParamSchema,
} from "../validators/payroll.validators.js";

export async function listPayroll(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = payrollQuerySchema.parse(req.query);
    res.json({ data: await payrollService.listPayroll(filters) });
  } catch (error) {
    next(error);
  }
}

export async function getPayroll(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = payrollIdParamSchema.parse(req.params);
    res.json({ data: await payrollService.getPayroll(id) });
  } catch (error) {
    next(error);
  }
}

export async function generatePayroll(req: Request, res: Response, next: NextFunction) {
  try {
    const input = generatePayrollSchema.parse(req.body);
    const data = await payrollService.generatePayroll(input);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function generateAllPayroll(req: Request, res: Response, next: NextFunction) {
  try {
    const input = generateAllPayrollSchema.parse(req.body);
    const data = await payrollService.generateAllPayroll(input);
    res.status(201).json({
      data,
      count: data.length,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePayrollStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = payrollIdParamSchema.parse(req.params);
    const input = payrollStatusSchema.parse(req.body);
    const data = await payrollService.updatePayrollStatus(
      id,
      input.status,
      input.notes,
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function payrollSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = payrollQuerySchema.pick({
      from: true,
      to: true,
    }).parse(req.query);

    res.json({ data: await payrollService.getPayrollSummary(filters) });
  } catch (error) {
    next(error);
  }
}