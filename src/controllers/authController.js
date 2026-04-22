const jwt = require("jsonwebtoken");
const config = require("../config/env");
const Customer = require("../models/Customer");
const { successResponse, errorResponse, asyncHandler } = require("../utils/helpers");

const signToken = (id) =>
  jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, password, dateOfBirth, address, verificationType, verificationNumber } = req.body;

  if (!firstName || !lastName || !email || !phone || !password || !dateOfBirth || !address) {
    return errorResponse(res, "All fields are required: firstName, lastName, email, phone, password, dateOfBirth, address");
  }

  if (!verificationType || !["BVN", "NIN"].includes(verificationType)) {
    return errorResponse(res, "verificationType must be either BVN or NIN");
  }

  if (!verificationNumber) {
    return errorResponse(res, "verificationNumber is required");
  }

  const existing = await Customer.findOne({ email: email.toLowerCase() });
  if (existing) {
    return errorResponse(res, "An account with this email already exists.", 409);
  }

  const customer = await Customer.create({
    firstName,
    lastName,
    email,
    phone,
    password,
    dateOfBirth,
    address,
    verificationType,
    verificationNumber,
    isVerified: false,
    status: "pending",
  });

  const token = signToken(customer._id);

  return successResponse(
    res,
    "Registration successful. Please complete BVN/NIN verification to activate your account.",
    { customer, token },
    201
  );
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return errorResponse(res, "Email and password are required.");
  }

  const customer = await Customer.findOne({ email: email.toLowerCase() }).select("+password");
  if (!customer || !(await customer.comparePassword(password))) {
    return errorResponse(res, "Invalid email or password.", 401);
  }

  const token = signToken(customer._id);
  customer.password = undefined;

  return successResponse(res, "Login successful.", { customer, token });
});

const getMe = asyncHandler(async (req, res) => {
  return successResponse(res, "Profile retrieved.", { customer: req.customer });
});

module.exports = { register, login, getMe };