import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import geminiRoutes from "./src/routes/gemini.js";
import itemRoutes from "./src/routes/items.js";
import conversationRoutes from "./src/routes/conversations.js";
import statsRoutes from "./src/routes/stats.js";
import networkRoutes from "./src/routes/network.js";
import { errorHandler, notFoundHandler } from "./src/middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  ...configuredOrigins,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(
  morgan(process.env.NODE_ENV === "production" ? "combined" : "dev")
);
app.use(express.json({ limit: "1mb" }));

app.use(
  "/api",
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "findit-campus-backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/gemini", geminiRoutes);
app.use("/api/network", networkRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/stats", statsRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`FindIt backend running on http://localhost:${PORT}`);
});
