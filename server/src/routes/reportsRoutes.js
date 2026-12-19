const express = require("express");
const {
  getInventoryReport,
} = require("../controllers/reportsController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/", getInventoryReport);

module.exports = router;