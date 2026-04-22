const router = require("express").Router();
const { seedIdentity, verifyIdentity, getStatus } = require("../controllers/onboardingController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.post("/seed-identity", seedIdentity);
router.post("/verify", verifyIdentity);
router.get("/status", getStatus);

module.exports = router;
