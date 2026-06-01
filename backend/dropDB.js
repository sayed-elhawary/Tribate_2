const mongoose = require("mongoose");

const MONGO_URI = "mongodb://127.0.0.1:27017/nilemix";

async function dropDB() {
  try {
    console.log("🔄 Connecting...");

    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;

    console.log("⚠ Dropping database...");

    await db.dropDatabase();

    console.log("🗑 Database dropped successfully");

    process.exit();
  } catch (err) {
    console.error("❌ Error:", err);
    process.exit(1);
  }
}

dropDB();