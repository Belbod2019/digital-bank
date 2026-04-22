const router = require("express").Router();
const { createAccount, getMyAccount, getBalance } = require("../controllers/accountController");
const { protect, requireVerified } = require("../middleware/authMiddleware");

router.use(protect);
router.post("/create", requireVerified, createAccount);
router.get("/me", getMyAccount);
router.get("/balance", getBalance);

module.exports = router;
