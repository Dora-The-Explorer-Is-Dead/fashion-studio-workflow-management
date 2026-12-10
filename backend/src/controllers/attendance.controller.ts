import type { RequestHandler } from "express";
import {
  attendanceIdParamSchema,
  attendanceQuerySchema,
  checkOutSchema,
  createAttendanceSchema,
  updateAttendanceSchema,
} from "../validators/employee.validators.js";
import * as service from "../services/attendance.service.js";

export const getAttendance: RequestHandler = async (req, res, next) => {
  try {
    const filters = attendanceQuerySchema.parse(req.query);
    const data = await service.listAttendance(filters);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const postAttendance: RequestHandler = async (req, res, next) => {
  try {
    const input = createAttendanceSchema.parse(req.body);
    const data = await service.createAttendance(input);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchAttendanceCheckOut: RequestHandler = async (req, res, next) => {
  try {
    const { id } = attendanceIdParamSchema.parse(req.params);
    const input = checkOutSchema.parse(req.body);
    const data = await service.checkOutAttendance(id, input.checkOut);

    if (!data) {
      res.status(404).json({
        success: false,
        message: "Open attendance record not found.",
      });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getAttendanceSummary: RequestHandler = async (req, res, next) => {
  try {
    const filters = attendanceQuerySchema.parse(req.query);
    const data = await service.getAttendanceSummary(filters);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getAttendanceRecord: RequestHandler = async (req, res, next) => {
  try {
    const { id } = attendanceIdParamSchema.parse(req.params);
    const [data] = await service.getAttendanceSummary({ id });

    if (!data) {
      res.status(404).json({ success: false, message: "Attendance record not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const patchAttendance: RequestHandler = async (req, res, next) => {
  try {
    const { id } = attendanceIdParamSchema.parse(req.params);
    const input = updateAttendanceSchema.parse(req.body);
    const data = await service.updateAttendance(id, input);

    if (!data) {
      res.status(404).json({ success: false, message: "Attendance record not found." });
      return;
    }

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
