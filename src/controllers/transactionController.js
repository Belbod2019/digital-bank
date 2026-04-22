const Account = require("../models/Account");
const Transaction = require("../models/Transaction");
const nibss = require("../services/nibssService");
const config = require("../config/env");
const { successResponse, errorResponse, asyncHandler, generateReference } = require("../utils/helpers");

const nameEnquiry = asyncHandler(async (req, res) => {
  const { accountNumber } = req.body;

  if (!accountNumber) return errorResponse(res, "accountNumber is required.");
  if (accountNumber.length !== 10) return errorResponse(res, "accountNumber must be 10 digits.");

  const result = await nibss.nameEnquiry({ accountNumber });
  console.log("NAME ENQUIRY RESULT:", JSON.stringify(result, null, 2));

  if (!result.success) {
    return errorResponse(res, `Name enquiry failed: ${result.message}`, 400);
  }

  return successResponse(res, "Name enquiry successful.", result.data);
});

const transfer = asyncHandler(async (req, res) => {
  const { recipientAccountNumber, amount, narration } = req.body;

  if (!recipientAccountNumber || !amount) {
    return errorResponse(res, "recipientAccountNumber and amount are required.");
  }

  const parsedAmount = Number(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return errorResponse(res, "Amount must be a positive number.");
  }

  if (recipientAccountNumber.length !== 10) {
    return errorResponse(res, "recipientAccountNumber must be 10 digits.");
  }

  const senderAccount = await Account.findOne({ customerId: req.customer._id });
  if (!senderAccount) return errorResponse(res, "You do not have a bank account.", 404);
  if (senderAccount.status !== "active") return errorResponse(res, "Your account is not active.", 403);
  if (senderAccount.accountNumber === recipientAccountNumber) {
    return errorResponse(res, "You cannot transfer to your own account.");
  }

  if (senderAccount.balance < parsedAmount) {
    return errorResponse(
      res,
      `Insufficient balance. Available: NGN ${senderAccount.balance.toLocaleString()}`,
      400
    );
  }

  const enquiry = await nibss.nameEnquiry({ accountNumber: recipientAccountNumber });
  if (!enquiry.success) {
    return errorResponse(res, `Recipient not found: ${enquiry.message}`, 404);
  }

  const recipientName = enquiry.data.accountName;
  const recipientBankName = enquiry.data.bankName;

  const isIntra = senderAccount.bankCode === config.bank.code;
  const txType = isIntra ? "intra_transfer" : "inter_transfer";

  const nibssResult = await nibss.transfer({
    from: senderAccount.accountNumber,
    to: recipientAccountNumber,
    amount: parsedAmount,
  });

  const txStatus = nibssResult.success ? "successful" : "failed";
  const nibssTxId = nibssResult.data?.transactionId || null;
  const newBalance = nibssResult.success
    ? senderAccount.balance - parsedAmount
    : senderAccount.balance;

  if (nibssResult.success) {
    await Account.findByIdAndUpdate(senderAccount._id, { balance: newBalance });

    if (isIntra) {
      await Account.findOneAndUpdate(
        { accountNumber: recipientAccountNumber },
        { $inc: { balance: parsedAmount } }
      );
    }
  }

  const reference = generateReference();

  await Transaction.create({
    customerId: req.customer._id,
    reference,
    nibssTransactionId: nibssTxId,
    type: "debit",
    transactionType: txType,
    amount: parsedAmount,
    narration: narration || "Transfer",
    senderAccountNumber: senderAccount.accountNumber,
    senderAccountName: senderAccount.accountName,
    senderBankCode: senderAccount.bankCode,
    recipientAccountNumber,
    recipientAccountName: recipientName,
    recipientBankCode: config.bank.code,
    recipientBankName,
    status: txStatus,
    balanceAfter: newBalance,
    nibssResponse: nibssResult.data || nibssResult.raw,
  });

  if (isIntra && nibssResult.success) {
    const recipientAccount = await Account.findOne({ accountNumber: recipientAccountNumber });
    if (recipientAccount) {
      await Transaction.create({
        customerId: recipientAccount.customerId,
        reference: `${reference}-CR`,
        nibssTransactionId: nibssTxId,
        type: "credit",
        transactionType: "intra_transfer",
        amount: parsedAmount,
        narration: narration || "Transfer",
        senderAccountNumber: senderAccount.accountNumber,
        senderAccountName: senderAccount.accountName,
        senderBankCode: senderAccount.bankCode,
        recipientAccountNumber,
        recipientAccountName: recipientName,
        recipientBankCode: senderAccount.bankCode,
        recipientBankName: senderAccount.bankName,
        status: "successful",
        balanceAfter: recipientAccount.balance,
      });
    }
  }

  if (!nibssResult.success) {
    return errorResponse(res, `Transfer failed: ${nibssResult.message}`, 400);
  }

  return successResponse(res, "Transfer successful.", {
    nibssTransactionId: nibssTxId,
    reference,
    amount: parsedAmount,
    recipientAccountNumber,
    recipientAccountName: recipientName,
    recipientBankName,
    narration: narration || "Transfer",
    newBalance,
    transferType: isIntra ? "Intra-bank" : "Inter-bank",
    status: "SUCCESS",
  });
});

const getHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type, status } = req.query;

  const filter = { customerId: req.customer._id };
  if (type && ["credit", "debit"].includes(type)) filter.type = type;
  if (status) filter.status = status;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * Number(limit))
      .limit(Number(limit)),
    Transaction.countDocuments(filter),
  ]);

  return successResponse(res, "Transaction history retrieved.", {
    transactions,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

const getTransactionStatus = asyncHandler(async (req, res) => {
  const { reference } = req.params;

  const tx = await Transaction.findOne({ reference, customerId: req.customer._id });
  if (!tx) return errorResponse(res, "Transaction not found.", 404);

  if (tx.status === "pending" && tx.nibssTransactionId) {
    const nibssResult = await nibss.getTransactionStatus({ transactionId: tx.nibssTransactionId });
    if (nibssResult.success && nibssResult.data?.status) {
      tx.status = nibssResult.data.status === "SUCCESS" ? "successful" : nibssResult.data.status.toLowerCase();
      await tx.save();
    }
  }

  return successResponse(res, "Transaction status retrieved.", { transaction: tx });
});

module.exports = { nameEnquiry, transfer, getHistory, getTransactionStatus };
