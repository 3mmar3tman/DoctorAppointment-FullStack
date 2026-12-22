const mongoose = require("mongoose");
require("dotenv").config();

const conectDB = async ({ throwOnError = false } = {}) => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");
    return connection;
  } catch (error) {
    if (throwOnError) throw error;

    console.error("MongoDB connection failed");
    process.exit(1);
  }
};

module.exports = conectDB;
