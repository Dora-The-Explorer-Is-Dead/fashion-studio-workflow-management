import { Router } from "express";

import {
  getPool,
  isDatabaseConfigured,
} from "../config/database.js";

const router = Router();

// API liveness check
router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Fashion Studio API is running.",
    data: {
      status: "healthy",
      service: "fashion-studio-api",
      timestamp: new Date().toISOString(),
    },
  });
});

// PostgreSQL readiness check
router.get("/database", async (_req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      success: false,
      message: "Database is not configured.",
    });
    return;
  }

  try {
    const result = await getPool().query(`
      SELECT current_database() AS database
    `);

    res.status(200).json({
      success: true,
      message: "Database connection successful.",
      data: {
        database: result.rows[0].database,
        status: "connected",
      },
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection unavailable.",
      data: {
        status: "disconnected",
      },
    });
  }
});

export default router;