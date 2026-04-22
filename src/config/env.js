require("dotenv").config();
const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || "development",

  mongo: {
    uri: process.env.MONGO_URI || "mongodb://localhost:27017/digital-bank",
  },

  jwt: {
    secret: process.env.JWT_SECRET || "fallback_secret_change_in_production",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },

  nibss: {
    baseUrl: process.env.NIBSS_BASE_URL || "https://nibssbyphoenix.onrender.com",
    apiKey: process.env.NIBSS_API_KEY,
    apiSecret: process.env.NIBSS_API_SECRET,
  },

  bank: {
    name: process.env.BANK_NAME,
    code: process.env.BANK_CODE,
    initialFunding: 15000,
  },
};

const required = ["NIBSS_API_KEY", "NIBSS_API_SECRET", "JWT_SECRET", "MONGO_URI"];
required.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`⚠️  Missing env var: ${key}`);
  }
});

module.exports = config;