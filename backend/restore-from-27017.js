const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";   // الهدف: Docker

const baseBackupPath = path.join(__dirname, "..", "backups");

if (!fs.existsSync(baseBackupPath)) {
  console.error("❌ No backups folder found");
  process.exit(1);
}

// أحدث backup (اللي عملته على 27017)
const backups = fs.readdirSync(baseBackupPath)
  .filter(f => !f.startsWith('.'))
  .sort()
  .reverse();

const latestBackup = backups[0];
const backupFolder = path.join(baseBackupPath, latestBackup);

console.log("🚀 Starting Restore");
console.log("📦 From backup (27017):", latestBackup);
console.log("📍 To MongoDB:", MONGO_URI);

async function restore() {
  try {
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ Connected to target database (27018)");

    const files = fs.readdirSync(backupFolder).filter(f => f.endsWith(".json"));

    console.log(`📋 Found ${files.length} collections in backup`);

    for (const file of files) {
      const collectionName = file.replace(".json", "");
      const filePath = path.join(backupFolder, file);
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));

      await db.collection(collectionName).deleteMany({});

      if (data.length > 0) {
        await db.collection(collectionName).insertMany(data);
        console.log(`✅ Restored: ${collectionName} (${data.length} documents)`);
      } else {
        console.log(`🟡 ${collectionName} (empty)`);
      }
    }

    // Restore uploads
    const uploadsBackup = path.join(backupFolder, "uploads");
    const uploadsDest = path.join(__dirname, "uploads");

    if (fs.existsSync(uploadsBackup)) {
      restoreFolder(uploadsBackup, uploadsDest);
      console.log("✅ uploads folder restored");
    }

    console.log("\n🎉 RESTORE COMPLETED on port 27018!");
    console.log("📦 From backup:", latestBackup);

  } catch (err) {
    console.error("❌ Restore Failed:", err.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

function restoreFolder(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const items = fs.readdirSync(src);
  for (const item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    if (fs.statSync(srcPath).isDirectory()) {
      restoreFolder(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

restore();
