import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import wearerRoutes from "./routes/wearer.routes.js";
import collectionRoutes from "./routes/collection.routes.js";
import articleRoutes from "./routes/article.routes.js";
import sizeChartRoutes from "./routes/size-chart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import dressRoutes from "./routes/dress.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import productionRoutes from "./routes/production.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import payrollRoutes from "./routes/payroll.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
import reportRoutes from "./routes/report.routes.js";

import userRoutes from "./routes/user.routes.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";

const app = express();

const allowedOrigins = (
  process.env.CORS_ORIGIN || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // One screen makes several requests; 100 ran out within minutes of real use.
  limit: Number(process.env.API_RATE_LIMIT) || 3000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/wearers", wearerRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/size-charts", sizeChartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/dresses", dressRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/production", productionRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;