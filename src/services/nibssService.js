const axios = require("axios");
const config = require("../config/env");

const nibss = axios.create({
  baseURL: config.nibss.baseUrl,
  timeout: 30000,
});

const getToken = async () => {
  const res = await nibss.post("/api/auth/token", {
    apiKey: config.nibss.apiKey,
    apiSecret: config.nibss.apiSecret,
  }, {
    headers: { "Content-Type": "application/json" }
  });
  return res.data.token;
};

const req = async (method, path, data = null, useAuth = true) => {
  try {
    const isGet = method.toLowerCase() === "get";
    const headers = {};
    if (!isGet) headers["Content-Type"] = "application/json";
    if (useAuth) headers["Authorization"] = `Bearer ${await getToken()}`;

    const response = await nibss({ method, url: path, data, headers });
    return { success: true, data: response.data };
  } catch (error) {
    const errData = error.response?.data || {};
    const message = errData.message || error.message || "NibssByPhoenix API error";
    const status = error.response?.status;
    console.error(`NIBSS [${method.toUpperCase()} ${path}] ${status}:`, message);
    return { success: false, message, status, raw: errData };
  }
};

const insertBvn = async ({ bvn, firstName, lastName, dob, phone }) =>
  req("post", "/api/insertBvn", { bvn, firstName, lastName, dob, phone }, false);

const insertNin = async ({ nin, firstName, lastName, dob }) =>
  req("post", "/api/insertNin", { nin, firstName, lastName, dob }, false);

const validateBvn = async ({ bvn }) =>
  req("post", "/api/validateBvn", { bvn }, false);

const validateNin = async ({ nin }) =>
  req("post", "/api/validateNin", { nin }, false);

const createAccount = async ({ kycType, kycID, dob }) =>
  req("post", "/api/account/create", { kycType, kycID, dob });

const nameEnquiry = async ({ accountNumber }) =>
  req("get", `/api/account/name-enquiry/${accountNumber}`);

const getAllAccounts = async () =>
  req("get", "/api/accounts");

const getBalance = async ({ accountNumber }) =>
  req("get", `/api/account/balance/${accountNumber}`);

const transfer = async ({ from, to, amount }) =>
  req("post", "/api/transfer", { from, to, amount: String(amount) });

const getTransactionStatus = async ({ transactionId }) =>
  req("get", `/api/transaction/${transactionId}`);

module.exports = {
  insertBvn,
  insertNin,
  validateBvn,
  validateNin,
  createAccount,
  nameEnquiry,
  getAllAccounts,
  getBalance,
  transfer,
  getTransactionStatus,
};
