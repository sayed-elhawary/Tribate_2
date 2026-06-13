// backend/removeImagesFromDB.js
// ⚠️ هذا السكريبت يحذف الصور من قاعدة البيانات مع عمل نسخة احتياطية
// يمكنك استعادة الصور في أي وقت من مجلد backups

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";

// إنشاء مجلد للنسخة الاحتياطية للصور
const backupImagesDir = path.join(__dirname, "backups", "images_backup_" + new Date().toISOString().replace(/[:.]/g, "-"));
fs.mkdirSync(backupImagesDir, { recursive: true });

console.log("📁 Images backup directory:", backupImagesDir);
console.log("⚠️ WARNING: This will remove all images from database!\n");

async function removeImagesFromDB() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ MongoDB Connected\n");

    // ====================== 1. Backup الصور من قاعدة البيانات ======================
    console.log("📀 Backing up images from database...");
    
    const Trip = require('./models/Trip');
    
    // جلب جميع التربات التي تحتوي على صور
    const tripsWithImages = await Trip.find({
      $or: [
        { imageData: { $exists: true, $ne: null } },
        { imageUrl: { $exists: true, $ne: null } }
      ]
    }).select('_id voucherNumber imageData imageUrl imagePath createdAt');
    
    console.log(`📸 Found ${tripsWithImages.length} trips with images in database`);
    
    // حفظ النسخة الاحتياطية
    const backupFile = path.join(backupImagesDir, "images_backup.json");
    fs.writeFileSync(backupFile, JSON.stringify(tripsWithImages, null, 2));
    console.log(`✅ Images backed up to: ${backupFile}`);
    
    // ====================== 2. حذف الصور من قاعدة البيانات ======================
    console.log("\n🗑️ Removing images from database...");
    
    // حذف imageData و imageUrl من جميع التربات
    const result = await Trip.updateMany(
      {
        $or: [
          { imageData: { $exists: true, $ne: null } },
          { imageUrl: { $exists: true, $ne: null } }
        ]
      },
      {
        $unset: {
          imageData: "",
          imageUrl: ""
        }
      }
    );
    
    console.log(`✅ Removed images from ${result.modifiedCount} trips`);
    console.log(`✅ Total documents modified: ${result.modifiedCount}`);
    
    // ====================== 3. إحصاءات نهائية ======================
    console.log("\n📊 FINAL STATISTICS:");
    console.log("========================================");
    
    const remainingWithImages = await Trip.countDocuments({
      $or: [
        { imageData: { $exists: true, $ne: null } },
        { imageUrl: { $exists: true, $ne: null } }
      ]
    });
    
    const tripsWithFileImages = await Trip.countDocuments({
      imagePath: { $exists: true, $ne: null }
    });
    
    const totalTrips = await Trip.countDocuments();
    
    console.log(`   📸 Total trips: ${totalTrips}`);
    console.log(`   🗑️ Removed from DB: ${result.modifiedCount}`);
    console.log(`   💾 Remaining in DB: ${remainingWithImages}`);
    console.log(`   📁 Images in files (kept): ${tripsWithFileImages}`);
    
    // ====================== 4. إنشاء ملف استعادة ======================
    const restoreScript = `#!/bin/bash
# استعادة الصور من النسخة الاحتياطية
# تاريخ النسخة: ${new Date().toISOString()}

echo "🔄 Restoring images from backup..."
cd ${__dirname}
node restoreImagesFromBackup.js
`;
    
    const restoreScriptPath = path.join(backupImagesDir, "restore_images.sh");
    fs.writeFileSync(restoreScriptPath, restoreScript);
    fs.chmodSync(restoreScriptPath, "755");
    
    console.log("\n📝 Restore script created:", restoreScriptPath);
    
    console.log("\n🎉 ========================================");
    console.log("🎉 IMAGES REMOVED FROM DATABASE SUCCESSFULLY!");
    console.log("🎉 ========================================");
    console.log("\n💾 Backup location:", backupImagesDir);
    console.log("📸 To restore images later, run:");
    console.log(`   node backend/restoreImagesFromBackup.js`);
    console.log("\n⚠️ NOTE:");
    console.log("   - Images in 'uploads/trips/' folder are KEPT");
    console.log("   - Only images stored in database are removed");
    console.log("   - You can restore them anytime from backup\n");
    
  } catch (err) {
    console.error("\n❌ Error:", err.message);
    console.error(err.stack);
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
    process.exit(0);
  }
}

// تأكيد قبل التنفيذ
console.log("⚠️  ⚠️  ⚠️  WARNING  ⚠️  ⚠️  ⚠️");
console.log("This script will REMOVE all images from database!");
console.log("A backup will be created first.");
console.log("\nPress ENTER to continue or Ctrl+C to cancel...");

process.stdin.once('data', () => {
  removeImagesFromDB();
});
