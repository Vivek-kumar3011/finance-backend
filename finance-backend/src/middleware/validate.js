// src/middleware/validate.js
// Wraps a Zod schema into an Express middleware for body or query validation.

const { badRequest } = require("../utils/response");

/**
 * @param {import("zod").ZodSchema} schema
 * @param {"body"|"query"|"params"} source — where to read data from
 */
const validate = (schema, source = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "root",
        message: issue.message,
      }));
      return badRequest(res, "Validation failed", errors);
    }

    // Replace with parsed/coerced data (e.g. defaults applied by Zod)
    req[source] = result.data;
    next();
  };
};

module.exports = validate;
