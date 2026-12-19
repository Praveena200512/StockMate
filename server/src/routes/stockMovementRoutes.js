
const express = require("express");

const {
  createMovement,
  getMovements,
  getProductMovements,
} = require("../controllers/stockMovementController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getMovements);
router.get("/product/:productId", getProductMovements);
router.post("/", createMovement);

module.exports = router;
