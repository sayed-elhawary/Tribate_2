const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27017/nilemix";
const date = new Date().toISOString().replace(/:/g, "-");
const basePath = "C:\\backub_GPS";   // غيرها لو عايز
const backupDir = path.join(basePath, date);
const uploadsBackupDir = path.join(backupDir, "uploads");

fs.mkdirSync(backupDir, { recursive: true });

// ====================== Backup Function ======================
async function backup() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;

    console.log("✅ MongoDB Connected");

    // جلب كل الـ Collections
    let collections = await db.listCollections().toArray();
    console.log(`📋 Found ${collections.length} collections`);

    // ====================== Backup Collections ======================
    for (let col of collections) {
      const name = col.name;
      const data = await db.collection(name).find({}).toArray();
      
      fs.writeFileSync(
        path.join(backupDir, `${name}.json`),
        JSON.stringify(data, null, 2)
      );
      console.log(`✅ Backed up: ${name} (${data.length} documents)`);
    }

    // ====================== Backup Important Models Even If Empty ======================
    const importantModels = [
      'trips', 'stations', 'mixers', 'tribemployees', 
      'users', 'notifications', 'stationexecutions'
    ];

    for (let modelName of importantModels) {
      try {
        const data = await db.collection(modelName).find({}).toArray();
        if (data.length > 0 || collections.some(c => c.name === modelName)) {
          fs.writeFileSync(
            path.join(backupDir, `${modelName}.json`),
            JSON.stringify(data, null, 2)
          );
          console.log(`✅ Forced backup: ${modelName} (${data.length} documents)`);
        }
      } catch (e) {
        console.log(`⚠️ Collection ${modelName} not accessible`);
      }
    }

    // ====================== Backup Uploads ======================
    const uploadsPath = path.join(__dirname, "uploads");
    copyFolderRecursive(uploadsPath, uploadsBackupDir);

    console.log("🎉 FULL BACKUP COMPLETED SUCCESSFULLY!");
    console.log("📁 Backup Location:", backupDir);
    
  } catch (err) {
    console.error("❌ Backup Failed:", err);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

// Copy Folder Function (نفس الكود القديم)
function copyFolderRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.log("⚠️ uploads folder not found");
    return;
  }
  fs.mkdirSync(dest, { recursive: true });
  const items = fs.readdirSync(src);
  for (let item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    if (fs.statSync(srcPath).isDirectory()) {
      copyFolderRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
  console.log("📸 uploads folder backed up");
}

backup();