const { v4: uuidv4 } = require("uuid");

const generateReference = () => {
  const timestamp = Date.now();
  const random = uuidv4().split("-")[0].toUpperCase();
  return `BANK-${timestamp}-${random}`;
};

const successResponse = (res, message, data = null, statusCode = 200) => {
  const response = { success: true, message };
  if (data !== null) response.data = data;
  return res.status(statusCode).json(response);
};

const errorResponse = (res, message, statusCode = 400, errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  generateReference,
  successResponse,
  errorResponse,
  asyncHandler,
};