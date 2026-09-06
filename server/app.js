// Express Application - Imported by server.js and test files

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { requestLogger } = require("./src/middleware/requestLogger");
const errorHandler = require("./src/middleware/errorHandler");

const app = express();
const allowedOrigin = process.env.CORS_ORIGIN;

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
    maxAge: 600,
  }),
);

// -- Rate Limiting -------------------------------------------------
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      type: "https://errors.asset-inventory.local/rate-limit-exceeded",
      title: "Too Many Requests",
      status: 429,
      detail: "Rate limit exceeded. Please wait before retrying.",
    },
  }),
);

app.use(requestLogger);
app.use((req, res, next) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  next();
});
app.use(express.json({ limit: "10KB" }));

// -- Health Check ---------------------------------------------------
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    version: process.env.npm_package_version || "3.1.0",
  });
});

// -- API Routes ----------------------------------------------------
app.use("/api/v1/assets", require("./src/routes/assets"));
app.use("/api/v1/employees", require("./src/routes/employees"));
app.use("/api/v1/assignments", require("./src/routes/assignments"));

// -- 404 for unmatched routes --------------------------------------
app.use((req, res) => {
  res
    .status(404)
    .type("application/problem+json")
    .json({
      type: "https://errors.asset-inventory.local/not-found",
      title: "Not Found",
      status: 404,
      detail: `${req.method} ${req.originalUrl} does not exist on this server.`,
      instanc: req.originalUrl,
    });
});

// -- Error middleware -----------------------------------------------
app.use(errorHandler);

module.exports = app;
