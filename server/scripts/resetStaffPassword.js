
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("../src/models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function resetPassword() {
  try {
    const password = await new Promise((resolve) => {
      rl.question("Enter your new Staff password: ", resolve);
    });

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await User.updateOne(
      { email: "staff@stockmate.com" },
      { $set: { passwordHash } }
    );

    if (result.matchedCount === 0) {
      throw new Error("Admin account not found.");
    }

    console.log("\nStaff password reset successfully!");
  } catch (error) {
    console.error("\nPassword reset failed:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
}

resetPassword();

