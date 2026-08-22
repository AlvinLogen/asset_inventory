const { randomUUID } = require("crypto");
const pino = require("pino");
const pinoHttp = require("pino-http");

// Base logger - used for app-level messages
const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport:
    process.env.NODE_ENV !== "production"
      ? { target: "pino-pretty", options: { colorize: true } }
      : undefined,
});

// HTTP request/response middleware
const requestLogger = pinoHttp({
  logger,
  genReqId(req, res) {
    const existing = req.headers["x-request-id"];
    const id = existing || randomUUID();
    res.setHeader("X-Request-ID", id);
    return id;
  },
  serializers: {
    req(req) {
      return {
        method: req.method,
        url: req.url,
        requestId: req.id,
      };
    },
    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
  customLogLevel(req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
});

module.exports = { requestLogger, logger };
