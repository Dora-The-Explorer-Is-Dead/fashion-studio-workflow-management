import type { RequestHandler } from "express";
import {
  createCompensationSchema,
  createEmployeeSchema,
  employeeIdParamSchema,
  employeeQuerySchema,
  updateEmployeeSchema,
} from "../validators/employee.validators.js";
import * as service from "../services/employee.service.js";

export const getEmployees: RequestHandler = async (req, res, next) => {
  try {
    const filters = employeeQuerySchema.parse(req.query);
    const data = await service.listEmployees(filters);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getEmployee: RequestHandler = async (req, res, next) => {
  try {
    const { id } = employeeIdParamSchema.parse(req.params);
    const data = await service.getEmployeeById(id);

    if (!data) {
      res.status(404).json({ success: false, message: "Employee not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postEmployee: RequestHandler = async (req, res, next) => {
  try {
    const input = createEmployeeSchema.parse(req.body);
    const data = await service.createEmployee(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchEmployee: RequestHandler = async (req, res, next) => {
  try {
    const { id } = employeeIdParamSchema.parse(req.params);
    const input = updateEmployeeSchema.parse(req.body);
    const data = await service.updateEmployee(id, input);

    if (!data) {
      res.status(404).json({ success: false, message: "Employee not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getEmployeeCompensation: RequestHandler = async (req, res, next) => {
  try {
    const { id } = employeeIdParamSchema.parse(req.params);
    const employee = await service.getEmployeeById(id);

    if (!employee) {
      res.status(404).json({ success: false, message: "Employee not found." });
      return;
    }

    const data = await service.listCompensation(id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postEmployeeCompensation: RequestHandler = async (req, res, next) => {
  try {
    const { id } = employeeIdParamSchema.parse(req.params);
    const input = createCompensationSchema.parse(req.body);
    const data = await service.addCompensation(id, input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};