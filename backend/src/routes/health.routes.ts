import { Router } from "express";
import {
  getPool,
  isDatabaseConfigured,
} from "../config/database.js";

const router = Router();

// API liveness check: does not require PostgreSQL.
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

// Database readiness check.
router.get("/database", async (_req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      success: false,
      message: "Database is not configured.",
      data: {
        database: "not_configured",
      },
    });
    return;
  }

  try {
    await getPool().query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "Database connection successful.",
      data: {
        database: "connected",
      },
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection unavailable.",
      data: {
        database: "disconnected",
      },
    });
  }
});

export default router;