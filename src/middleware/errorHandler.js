const { AppError } = require("../errors/AppError");

const errorHandler = (err, req, res, next) => {
  const requestId = req.id || "unkonwn";

  if (err instanceof AppError) {
    // Log internal databse details server-side
    if (err.statusCode === 500 && err.internalDetail) {
      req.log
        ? req.log.error(
            { err: err.internalDetail, requestId },
            "Database Error",
          )
        : console.error("[DB ERROR]", requestId, err.internalDetail);
    }

    const problem = {
      type: err.type,
      title: err.title,
      status: err.statusCode,
      detail:
        err.statusCode === 500
          ? "An unexpeted error occurred. Please try again"
          : err.detail || err.message,
      instance: req.originalUrl,
    };

    return res.status(err.statusCode).json(problem);
  }

  //Unexpected error - not an AppError
  const logFn = req.log ? req.log.error.bind(req.log) : console.error;
  logFn({ err, requestId }, "Unhandled error in middleware stack");

  return res.status(500).json({
    type: "https://errors.asset-inventory.local/internal-error",
    title: "Internal Server Error",
    status: 500,
    detail: "An unexpected error occurred",
    instance: req.originalUrl,
  });
};

module.exports = errorHandler;
