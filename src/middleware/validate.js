// Zod validation middleware factory
const { ValidationError } = require("../errors/AppError");

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      // Format all Zod errors
      const detail = result.error.issues
        .map(
          (e) => `${e.path.length ? e.path.join(".") + ": " : ""}${e.message}`,
        )
        .join("; ");
      return next(new ValidationError(detail));
    }

    req.body = result.data;
    next();
  };
}

module.exports = validate;
