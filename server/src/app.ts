import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, integrationStatus } from "./config/env.js";
import { generalLimiter } from "./middleware/rateLimit.js";
import adminRoutes from "./routes/admin.js";
import assistantRoutes from "./routes/assistant.js";
import authRoutes from "./routes/auth.js";
import caseRoutes from "./routes/cases.js";
import directoryRoutes from "./routes/directory.js";
import messageRoutes from "./routes/messages.js";
import professionalRoutes from "./routes/professionals.js";
import requestRoutes from "./routes/requests.js";

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "same-site" },
    })
  );
  app.use(
    cors({
      origin: [
        env.APP_ORIGIN,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
      ],
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(generalLimiter);

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "SAFENEST API",
      integrations: integrationStatus,
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/requests", requestRoutes);
  app.use("/api/cases", caseRoutes);
  app.use("/api/professionals", professionalRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/directory", directoryRoutes);
  app.use("/api/assistant", assistantRoutes);
  app.use("/api", adminRoutes);

  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err.message.includes("Unsupported file type")) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: "Internal server error" });
    }
  );

  return app;
}
