const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27017/nilemix";

// ===============================
// 📁 Base Backup Path
// ===============================
const baseBackupPath = "C:\\backub_GPS";

if (!fs.existsSync(baseBackupPath)) {
  console.error("❌ Backup folder not found:", baseBackupPath);
  process.exit(1);
}

const backups = fs.readdirSync(baseBackupPath);

if (!backups.length) {
  console.error("❌ No backups found!");
  process.exit(1);
}

// 🔥 أحدث Backup تلقائي
const latestBackup = backups.sort().pop();
const backupFolder = path.join(baseBackupPath, latestBackup);

console.log("📦 Using backup:", latestBackup);

// ===============================
// 📁 Uploads Path (FIXED)
// ===============================
const uploadsRestorePath = path.join(__dirname, "uploads");

// ===============================
// 📁 Restore uploads (recursive)
// ===============================
function restoreFolder(src, dest) {
  if (!fs.existsSync(src)) {
    console.log("⚠ uploads backup not found, skipping...");
    return;
  }

  fs.mkdirSync(dest, { recursive: true });

  const items = fs.readdirSync(src);

  for (const item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);

    const stat = fs.statSync(srcPath);

    if (stat.isDirectory()) {
      restoreFolder(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// ===============================
// 🚀 Restore DB
// ===============================
async function restore() {
  try {
    console.log("🔄 Connecting to MongoDB...");

    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;

    console.log("✅ MongoDB Connected");

    const files = fs.readdirSync(backupFolder);

    for (const file of files) {
      if (!file.endsWith(".json")) continue;

      const collectionName = file.replace(".json", "");
      const filePath = path.join(backupFolder, file);

      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));

      if (Array.isArray(data) && data.length) {
        console.log(`♻ Restoring: ${collectionName}`);

        await db.collection(collectionName).deleteMany({});
        await db.collection(collectionName).insertMany(data);

        console.log(`✅ Restored: ${collectionName}`);
      }
    }

    // ===============================
    // 📁 Restore uploads (FIXED NAME)
    // ===============================
    const uploadsBackup = path.join(backupFolder, "uploads");

    if (fs.existsSync(uploadsBackup)) {
      restoreFolder(uploadsBackup, uploadsRestorePath);
      console.log("📁 uploads restored");
    } else {
      console.log("⚠ No uploads folder in backup");
    }

    console.log("🎉 RESTORE COMPLETED SUCCESSFULLY");
    console.log("📦 Backup:", latestBackup);

    process.exit();
  } catch (err) {
    console.error("❌ Restore Failed:", err);
    process.exit(1);
  }
}

restore();