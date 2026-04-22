const express = require("express");
const morgan = require("morgan");
const config = require("./config/env");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const onboardingRoutes = require("./routes/onboardingRoutes");
const accountRoutes = require("./routes/accountRoutes");
const transactionRoutes = require("./routes/transactionRoutes");

const app = express();

app.use(express.json());
app.use(morgan(config.nodeEnv === "development" ? "dev" : "combined"));

app.get("/", (req, res) =>
  res.json({ status: "ok", bank: config.bank.name || "Digital Bank", time: new Date() })
);

app.use("/api/auth", authRoutes);
app.use("/api/onboarding", onboardingRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/transactions", transactionRoutes);

app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` })
);

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, message: "Internal server error.", error: err.message });
});

const start = async () => {
  await connectDB();
  app.listen(config.port, () => {
    console.log(`\n🚀 Digital Bank running on port ${config.port}`);
    console.log(`   ENV : ${config.nodeEnv}`);
    console.log(`   BANK: ${config.bank.name || "Not set"}`);
    console.log(`   NIBSS: ${config.nibss.baseUrl}\n`);
  });
};

start();