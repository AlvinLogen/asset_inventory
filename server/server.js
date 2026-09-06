// server.js - startup, env validation, graceful shutdown
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { z } = require("zod");

// -- Environment validation ---------------------------------
const envSchema = z.object({
  DB_SERVER: z.string().min(1, "DB_SERVER is required"),
  DB_NAME: z.string().min(1, "DB_NAME is required"),
  DB_USER: z.string().min(1, "DB_USER is required"),
  DB_PASSWORD: z.string().min(1, "DB_PASSWORD is required"),
  DB_PORT: z.string().min(1, "DB_PORT is required"),
  PORT: z.string().optional().default("3000"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .optional()
    .default("development"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "silent"])
    .optional()
    .default("info"),
  CORS_ORIGIN: z.string().url("CORS_ORIGIN msut be a valid origin URL"),
});

const envResult = envSchema.safeParse(process.env);

if (!envResult.success) {
  console.error("STARTUP FAILED - missing or invalid environment variables");
  envResult.error.issues.forEach((issue) => {
    console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  });
  process.exit(1);
}

const PORT = Number(process.env.PORT || 3000);

// -- Imports ---------------------------------------------------------------
const app = require("./app");
const { getPool, closePool } = require("./src/db");
const { logger } = require("./src/middleware/requestLogger");

// -- Global Process Handlers -----------------------------------------------
process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection - exiting");
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception - exiting");
  process.exit(1);
});

// -- Startup ---------------------------------------------------------------
async function start() {
  try {
    await getPool();
    logger.info("Database pool connected.");

    const httpServer = app.listen(PORT, () => {
      logger.info(
        { port: PORT, env: process.env.NODE_ENV },
        "Server listening",
      );
    });

    // -- Graceful Shutdown --------------------------------------------------
    async function shutdown(signal) {
      logger.info({ signal }, "Shutdown signal received.");
      httpServer.close(async () => {
        await closePool();
        logger.info("Graceful shutdown complete");
        process.exit(0);
      });
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.error({ error }, "Failed to start server");
    process.exit(1);
  }
}

start();
