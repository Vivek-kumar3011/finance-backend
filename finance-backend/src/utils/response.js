// src/utils/response.js
// Consistent response shape across all endpoints.

const success = (res, data = null, message = "Success", statusCode = 200) => {
  const body = { success: true, message };
  if (data !== null) body.data = data;
  return res.status(statusCode).json(body);
};

const created = (res, data, message = "Created successfully") =>
  success(res, data, message, 201);

const error = (res, message = "Something went wrong", statusCode = 500, errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

const notFound = (res, message = "Resource not found") =>
  error(res, message, 404);

const unauthorized = (res, message = "Unauthorized") =>
  error(res, message, 401);

const forbidden = (res, message = "Forbidden: insufficient permissions") =>
  error(res, message, 403);

const badRequest = (res, message = "Bad request", errors = null) =>
  error(res, message, 400, errors);

const paginate = (items, page, limit, total) => ({
  items,
  pagination: {
    page,
    limit,
    total,
    total_pages: Math.ceil(total / limit),
    has_next: page * limit < total,
    has_prev: page > 1,
  },
});

module.exports = { success, created, error, notFound, unauthorized, forbidden, badRequest, paginate };
