const Account = require("../models/Account");
const Transaction = require("../models/Transaction");
const nibss = require("../services/nibssService");
const config = require("../config/env");
const { successResponse, errorResponse, asyncHandler, generateReference } = require("../utils/helpers");

const createAccount = asyncHandler(async (req, res) => {
  const customer = req.customer;

  if (!customer.isVerified) {
    return errorResponse(res, "Complete BVN/NIN verification before creating an account.", 403);
  }

  const existing = await Account.findOne({ customerId: customer._id });
  if (existing) {
    return errorResponse(res, "You already have a bank account. Maximum one account per customer.", 409);
  }

  const nibssResult = await nibss.createAccount({
    kycType: customer.verificationType.toLowerCase(),
    kycID: customer.verificationNumber,
    dob: customer.dateOfBirth,
  });

  if (!nibssResult.success) {
    return errorResponse(res, `Account creation failed: ${nibssResult.message}`, 400);
  }

  // NIBSS returns data.account with the account details
  const accountData = nibssResult.data.account;

  const account = await Account.create({
    customerId: customer._id,
    accountNumber: accountData.accountNumber,
    accountName: accountData.accountName || `${customer.firstName} ${customer.lastName}`,
    bankCode: accountData.bankCode || config.bank.code,
    bankName: config.bank.name,
    balance: accountData.balance ?? config.bank.initialFunding,
    status: "active",
  });

  await Transaction.create({
    customerId: customer._id,
    reference: generateReference(),
    nibssTransactionId: null,
    type: "credit",
    transactionType: "initial_funding",
    amount: account.balance,
    narration: "Initial account funding",
    senderAccountNumber: "NIBSS_TREASURY",
    senderAccountName: "NIBSS Treasury",
    senderBankCode: "000",
    recipientAccountNumber: account.accountNumber,
    recipientAccountName: account.accountName,
    recipientBankCode: account.bankCode,
    recipientBankName: account.bankName,
    status: "successful",
    balanceAfter: account.balance,
  });

  return successResponse(
    res,
    `Account created and pre-funded with NGN ${account.balance.toLocaleString()}.`,
    { account },
    201
  );
});

const getMyAccount = asyncHandler(async (req, res) => {
  const account = await Account.findOne({ customerId: req.customer._id });
  if (!account) return errorResponse(res, "No account found. Please create one first.", 404);
  return successResponse(res, "Account retrieved.", { account });
});

const getBalance = asyncHandler(async (req, res) => {
  const account = await Account.findOne({ customerId: req.customer._id });
  if (!account) return errorResponse(res, "No account found.", 404);

  const nibssResult = await nibss.getBalance({ accountNumber: account.accountNumber });

  if (!nibssResult.success) {
    return successResponse(res, "Balance retrieved (cached).", {
      accountNumber: account.accountNumber,
      accountName: account.accountName,
      balance: account.balance,
      currency: "NGN",
      source: "local_cache",
    });
  }

  const liveBalance = nibssResult.data?.balance ?? account.balance;
  await Account.findByIdAndUpdate(account._id, { balance: liveBalance });

  return successResponse(res, "Balance retrieved.", {
    accountNumber: account.accountNumber,
    accountName: account.accountName,
    balance: liveBalance,
    currency: "NGN",
    source: "live",
  });
});

module.exports = { createAccount, getMyAccount, getBalance };