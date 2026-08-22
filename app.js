// Express Application - Imported by server.js and test files

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { requestLogger } = require("./src/middleware/requestLogger");
const errorHandler = require("./src/middleware/errorHandler");

const app = express();

// -- Security headers ----------------------------------------------
app.use(helmet());

// -- CORS ----------------------------------------------------------

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
  }),
);

// -- Rate Limiting -------------------------------------------------
const limiter = rateLimit({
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
});

app.use(limiter);

// -- Request Logging ------------------------------------------------
app.use(requestLogger);

// -- Body Parsing ---------------------------------------------------
app.use(express.json({ limit: "10KB" }));

// -- Health Check ---------------------------------------------------
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    version: process.env.npm_package_version || "1.0.0",
  });
});

// -- API Routes ----------------------------------------------------
app.use("/api/v1/assets", require("./src/routes/assets"));
app.use("/api/v1/employees", require("./src/routes/employees"));
app.use("/api/v1/assignments", require("./src/routes/assignments"));

// -- 404 for unmatched routes --------------------------------------
app.use((req, res) => {
  res.status(404).json({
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
