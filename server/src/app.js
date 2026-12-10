import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { ApiError } from "./utils/ApiError.js";
import { ApiResponse } from "./utils/ApiResponse.js";
import authRoutes from "./routes/authRoutes.js";
import businessRoutes from "./routes/businessRoutes.js";
import accountRoutes from "./routes/accountRoutes.js";
import journalRoutes from "./routes/journalRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import partyRoutes from "./routes/partyRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import purchaseRoutes from "./routes/purchaseRoutes.js";
import saleRoutes from "./routes/saleRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import cashBankRoutes from "./routes/cashBankRoutes.js";
import expenseCapitalRoutes from "./routes/expenseCapitalRoutes.js";
import capitalRoutes from "./routes/capitalRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import tractorWorkRoutes from "./routes/tractorWorkRoutes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    })
  );
  app.use((req, _res, next) => {
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    if (
      env.authCookieSameSite !== "none" ||
      safeMethods.includes(req.method)
    ) {
      return next();
    }

    const origin = req.get("origin");
    if (origin && origin !== env.clientOrigin) {
      return next(new ApiError(403, "Cross-origin request rejected"));
    }

    return next();
  });
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(cookieParser());

  if (env.nodeEnv !== "test") {
    app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
  }

  app.use(
    "/api/v1",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false
    })
  );

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/businesses", businessRoutes);
  app.use("/api/v1/accounts", accountRoutes);
  app.use("/api/v1/journals", journalRoutes);
  app.use("/api/v1/reports", reportRoutes);
  app.use("/api/v1/parties", partyRoutes);
  app.use("/api/v1/inventory", inventoryRoutes);
  app.use("/api/v1/purchases", purchaseRoutes);
  app.use("/api/v1/sales", saleRoutes);
  app.use("/api/v1/payments", paymentRoutes);
  app.use("/api/v1/cash-banks", cashBankRoutes);
  app.use("/api/v1/expenses", expenseCapitalRoutes);
  app.use("/api/v1/capital", capitalRoutes);
  app.use("/api/v1/tractor-work", tractorWorkRoutes);
  app.use("/api/v1/audit-logs", auditRoutes);

  app.get("/api/v1/health", (_req, res) => {
    const response = new ApiResponse(
      200,
      { status: "ok", service: "sand-business-manager" },
      "Service is healthy"
    );
    res.status(response.statusCode).json(response.body);
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
