// backend/backup.js
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";
const basePath = path.join(__dirname, "..", "backups");

// إنشاء مجلد الباك اب
const date = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = path.join(basePath, date);
fs.mkdirSync(backupDir, { recursive: true });

console.log("📁 Backup directory created:", backupDir);

// ====================== قائمة جميع النماذج المهمة ======================
const ALL_MODELS = [
  // النماذج الأساسية
  'stations',
  'users',
  'mixers',
  'tribemployees',
  'trips',
  'notifications',
  'stationexecutions',
  'pourlocations',
  'productionreports',     // ✅ تقرير الإنتاج
  // نماذج إضافية
  'cameras',
  'violations',
  'equipmentsims',
  'gpsdevices',
  'praccounts',
  'companyequipments',
  'maintenancereports',
  'driverfollowups',
  'securitystaffs',
  'employeegpsdevices',
  'gpsstocks'
];

async function backup() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ MongoDB Connected");

    // جلب كل الـ Collections الموجودة فعلياً
    const collections = await db.listCollections().toArray();
    const existingNames = collections.map(c => c.name);
    console.log(`📋 Found ${collections.length} existing collections`);

    // ====================== Backup لكل Collection موجودة ======================
    for (let col of collections) {
      const name = col.name;
      try {
        const data = await db.collection(name).find({}).toArray();
        const filePath = path.join(backupDir, `${name}.json`);
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        console.log(`✅ Backed up: ${name} (${data.length} documents)`);
      } catch (err) {
        console.error(`❌ Error backing up ${name}:`, err.message);
      }
    }

    // ====================== Forced Backup للـ Collections المهمة (حتى لو فارغة) ======================
    for (let modelName of ALL_MODELS) {
      if (!existingNames.includes(modelName)) {
        const filePath = path.join(backupDir, `${modelName}.json`);
        fs.writeFileSync(filePath, JSON.stringify([], null, 2));
        console.log(`✅ Forced empty backup: ${modelName}`);
      }
    }

    // ====================== Backup uploads Folder ======================
    const uploadsPath = path.join(__dirname, "uploads");
    const uploadsBackupDir = path.join(backupDir, "uploads");

    if (fs.existsSync(uploadsPath)) {
      copyFolderRecursive(uploadsPath, uploadsBackupDir);
      console.log("✅ uploads folder backed up successfully");
    } else {
      console.log("⚠️ No uploads folder found to backup");
    }

    // ====================== إنشاء ملف metadata عن الباك اب ======================
    const metadata = {
      backupDate: new Date().toISOString(),
      collectionsCount: existingNames.length,
      collections: existingNames,
      totalCollections: ALL_MODELS.length
    };
    fs.writeFileSync(path.join(backupDir, "metadata.json"), JSON.stringify(metadata, null, 2));
    console.log("✅ Metadata saved");

    console.log("\n🎉 FULL BACKUP COMPLETED SUCCESSFULLY!");
    console.log("📁 Backup Location:", backupDir);
    console.log(`📊 Total collections backed up: ${existingNames.length}`);

  } catch (err) {
    console.error("❌ Backup Failed:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
    process.exit(0);
  }
}

// ====================== دالة نسخ المجلدات ======================
function copyFolderRecursive(src, dest) {
  if (!fs.existsSync(src)) return;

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
}

backup();
