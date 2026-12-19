
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../src/models/User");

const makeAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const email = process.argv[2];

    if (!email) {
      throw new Error("Please provide the user's email address.");
    }

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { $set: { role: "admin" } },
      { returnDocument: "after" }
    );

    if (!user) {
      throw new Error("User not found. Register the account first.");
    }

    console.log("Admin role assigned successfully!");
    console.log({
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

makeAdmin();
