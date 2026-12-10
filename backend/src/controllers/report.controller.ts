import type { Request, Response, NextFunction } from "express";
import * as service from "../services/report.service.js";
import { z } from "zod";

const querySchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
}).refine((v) => !v.from || !v.to || v.from <= v.to, {
  message: "The start date must not be after the end date",
});

export async function dashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await service.getStudioDashboard() });
  } catch (error) {
    next(error);
  }
}

export async function financialOverview(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await service.getFinancialOverview() });
  } catch (error) {
    next(error);
  }
}

function reportHandler(view: service.ReportView) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = querySchema.parse(req.query);
      res.json({ data: await service.getReport(view, filters) });
    } catch (error) {
      next(error);
    }
  };
}

export const orderPayments = reportHandler("v_order_payment_summary");
export const productionProgress = reportHandler("v_production_progress");
export const employeeWork = reportHandler("v_employee_work_summary");
export const dressMaterialCosts = reportHandler("v_dress_material_cost");
export const dressLabourCosts = reportHandler("v_dress_labour_cost");
export const deliveryReport = reportHandler("v_delivery_summary");
export const payrollReport = reportHandler("v_payroll_summary");
export const attendanceReport = reportHandler("v_employee_attendance_summary");
export const inventoryReport = reportHandler("v_inventory_stock");
