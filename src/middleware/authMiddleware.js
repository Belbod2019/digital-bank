const jwt = require("jsonwebtoken");
const config = require("../config/env");
const Customer = require("../models/Customer");
const { errorResponse } = require("../utils/helpers");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(res, "Access denied. No token provided.", 401);
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (err) {
      return errorResponse(res, "Invalid or expired token. Please log in again.", 401);
    }

    const customer = await Customer.findById(decoded.id);
    if (!customer) {
      return errorResponse(res, "Customer no longer exists.", 401);
    }
    if (customer.status === "suspended") {
      return errorResponse(res, "Your account has been suspended. Contact support.", 403);
    }

    req.customer = customer;
    next();
  } catch (error) {
    return errorResponse(res, "Authentication error.", 500);
  }
};

const requireVerified = (req, res, next) => {
  if (!req.customer.isVerified) {
    return errorResponse(
      res,
      "You must complete BVN/NIN verification before performing this action.",
      403
    );
  }
  next();
};

module.exports = { protect, requireVerified };