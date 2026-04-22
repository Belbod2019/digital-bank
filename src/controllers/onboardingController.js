const Customer = require("../models/Customer");
const nibss = require("../services/nibssService");
const { successResponse, errorResponse, asyncHandler } = require("../utils/helpers");

const seedIdentity = asyncHandler(async (req, res) => {
  const customer = req.customer;
  const { phone } = req.body;

  let result;

  if (customer.verificationType === "BVN") {
    if (!phone) return errorResponse(res, "phone is required when seeding BVN.");
    result = await nibss.insertBvn({
      bvn: customer.verificationNumber,
      firstName: customer.firstName,
      lastName: customer.lastName,
      dob: customer.dateOfBirth,
      phone,
    });
  } else {
    result = await nibss.insertNin({
      nin: customer.verificationNumber,
      firstName: customer.firstName,
      lastName: customer.lastName,
      dob: customer.dateOfBirth,
    });
  }

  if (!result.success && result.status !== 409) {
    return errorResponse(res, `Failed to register identity: ${result.message}`, 400);
  }

  return successResponse(
    res,
    `${customer.verificationType} registered in NIBSS. Now call /verify to validate.`
  );
});

const verifyIdentity = asyncHandler(async (req, res) => {
  const customer = req.customer;

  if (customer.isVerified) {
    return successResponse(res, "Already verified.", { customer });
  }

  let result;
  if (customer.verificationType === "BVN") {
    result = await nibss.validateBvn({ bvn: customer.verificationNumber });
  } else {
    result = await nibss.validateNin({ nin: customer.verificationNumber });
  }

  if (!result.success || result.data?.valid === false) {
    return errorResponse(
      res,
      `${customer.verificationType} validation failed: ${result.message || "Identity not found in NIBSS store."}`,
      400
    );
  }

  const nibssFirstName = result.data.firstName?.toLowerCase();
  const nibssLastName = result.data.lastName?.toLowerCase();

  if (
    nibssFirstName &&
    nibssLastName &&
    (nibssFirstName !== customer.firstName.toLowerCase() ||
      nibssLastName !== customer.lastName.toLowerCase())
  ) {
    return errorResponse(res, "Name mismatch between your registration and NIBSS records.", 400);
  }

  customer.isVerified = true;
  customer.status = "verified";
  await customer.save();

  return successResponse(
    res,
    `${customer.verificationType} verified successfully. You may now create your bank account.`,
    { customer }
  );
});

const getStatus = asyncHandler(async (req, res) => {
  const { isVerified, status, verificationType } = req.customer;
  return successResponse(res, "Verification status.", { isVerified, status, verificationType });
});

module.exports = { seedIdentity, verifyIdentity, getStatus };