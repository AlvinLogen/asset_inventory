const { ValidationError } = require("../errors/AppError");

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const detail = result.error.issues
        .map((issue) => `${issue.path.join(".") || "query"} : ${issue.message}`)
        .join("; ");
      return next(new ValidationError(detail));
    }

    req.validateQuery = result.data;
    next();
  };
}

module.exports = validateQuery;
