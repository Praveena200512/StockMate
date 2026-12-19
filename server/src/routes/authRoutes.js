
const express = require("express");

const {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  createStaff,
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const router = express.Router();

// Public authentication
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Admin-only staff account creation
router.post("/staff", protect, adminOnly, createStaff);

// Authenticated user profile
router.get("/me", protect, getMe);

// Public registration is intentionally disabled.
// Do not add router.post("/register", register).

module.exports = router;
