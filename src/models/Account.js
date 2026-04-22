const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },

    accountNumber: { type: String, required: true, unique: true },
    accountName: { type: String, required: true },
    bankCode: { type: String, required: true },
    bankName: { type: String, required: true },

    balance: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["active", "frozen", "closed"],
      default: "active",
    },

    currency: { type: String, default: "NGN" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Account", accountSchema);