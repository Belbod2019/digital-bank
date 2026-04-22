const router = require("express").Router();
const { nameEnquiry, transfer, getHistory, getTransactionStatus } = require("../controllers/transactionController");
const { protect, requireVerified } = require("../middleware/authMiddleware");

router.use(protect);
router.use(requireVerified);
router.post("/name-enquiry", nameEnquiry);
router.post("/transfer", transfer);
router.get("/", getHistory);
router.get("/:reference/status", getTransactionStatus);

module.exports = router;
