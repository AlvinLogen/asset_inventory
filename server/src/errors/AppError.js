class AppError extends Error {
  constructor(message, statusCode, type) {
    super(message);
    this.statusCode = statusCode;
    this.type = type;
    this.name = this.constructor.name;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

// 400 Bad Request - client sent invalid data
class ValidationError extends AppError {
  constructor(detail) {
    super(
      "Validation failed",
      400,
      "https://errors.asset-inventory.local/validation-error",
    );
    this.title = "Validation Error";
    this.detail = detail;
  }
}

// 404 Not Found - the requested resource does not exist
class NotFoundError extends AppError {
  constructor(resource, id) {
    super(
      `${resource} not found`,
      404,
      "https://errors.asset-inventory.local/not-found",
    );
    this.title = "Not Found";
    this.detail = `No ${resource} exists with id ${id}`;
  }
}

// 500 Internal Server Error - database or unexpected failure
class DatabaseError extends AppError {
  constructor(internalDetail) {
    super(
      "A database error occurred",
      500,
      "https://errors.asset-inventory.local/database-error",
    );
    this.title = "Database Error";
    this.internalDetail = internalDetail;
  }
}

module.exports = { AppError, ValidationError, NotFoundError, DatabaseError };
