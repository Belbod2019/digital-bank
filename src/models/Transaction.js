const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    reference: { type: String, required: true, unique: true },
    nibssTransactionId: { type: String, default: null },

    type: { type: String, enum: ["credit", "debit"], required: true },
    transactionType: {
      type: String,
      enum: ["intra_transfer", "inter_transfer", "initial_funding"],
      required: true,
    },

    amount: { type: Number, required: true },
    narration: { type: String, default: "" },

    senderAccountNumber: { type: String, required: true },
    senderAccountName: { type: String, required: true },
    senderBankCode: { type: String, default: null },

    recipientAccountNumber: { type: String, required: true },
    recipientAccountName: { type: String, required: true },
    recipientBankCode: { type: String, required: true },
    recipientBankName: { type: String, default: null },

    status: {
      type: String,
      enum: ["pending", "successful", "failed", "reversed"],
      default: "pending",
    },

    balanceAfter: { type: Number, default: null },
    nibssResponse: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);