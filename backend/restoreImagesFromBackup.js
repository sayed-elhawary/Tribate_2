// backend/restoreImagesFromBackup.js
// استعادة الصور من أحدث نسخة احتياطية

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";

async function restoreImages() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ MongoDB Connected\n");
    
    // العثور على أحدث نسخة احتياطية للصور
    const backupsDir = path.join(__dirname, "backups");
    const imageBackups = fs.readdirSync(backupsDir)
      .filter(f => f.startsWith("images_backup_") && fs.statSync(path.join(backupsDir, f)).isDirectory())
      .sort()
      .reverse();
    
    if (imageBackups.length === 0) {
      console.error("❌ No image backups found!");
      process.exit(1);
    }
    
    const latestBackup = imageBackups[0];
    const backupPath = path.join(backupsDir, latestBackup);
    const backupFile = path.join(backupPath, "images_backup.json");
    
    console.log(`📦 Using backup: ${latestBackup}`);
    console.log(`📁 Backup path: ${backupPath}\n`);
    
    if (!fs.existsSync(backupFile)) {
      console.error("❌ Backup file not found:", backupFile);
      process.exit(1);
    }
    
    // قراءة النسخة الاحتياطية
    const backupData = JSON.parse(fs.readFileSync(backupFile, "utf-8"));
    console.log(`📸 Found ${backupData.length} images in backup\n`);
    
    const Trip = require('./models/Trip');
    
    let restored = 0;
    let skipped = 0;
    
    for (const item of backupData) {
      const trip = await Trip.findById(item._id);
      
      if (trip) {
        // استعادة الصور فقط إذا كانت التربة لا تزال موجودة
        let needsUpdate = false;
        
        if (item.imageData && !trip.imageData && !trip.imagePath) {
          trip.imageData = item.imageData;
          needsUpdate = true;
        }
        
        if (item.imageUrl && !trip.imageUrl && !trip.imagePath) {
          trip.imageUrl = item.imageUrl;
          needsUpdate = true;
        }
        
        if (needsUpdate) {
          await trip.save();
          restored++;
          if (restored % 10 === 0) {
            console.log(`   📸 Restored ${restored}/${backupData.length} images...`);
          }
        } else {
          skipped++;
        }
      } else {
        skipped++;
      }
    }
    
    console.log("\n📊 RESTORE RESULTS:");
    console.log("========================================");
    console.log(`   ✅ Restored: ${restored} images`);
    console.log(`   ⏭️ Skipped: ${skipped} (trip not found or already has image)`);
    console.log(`   📦 Total in backup: ${backupData.length}`);
    
    // إحصاءات نهائية
    const tripsWithDbImages = await Trip.countDocuments({
      $or: [
        { imageData: { $exists: true, $ne: null } },
        { imageUrl: { $exists: true, $ne: null } }
      ]
    });
    
    const tripsWithFileImages = await Trip.countDocuments({
      imagePath: { $exists: true, $ne: null }
    });
    
    console.log("\n📸 CURRENT STATUS:");
    console.log(`   💾 Images in DB: ${tripsWithDbImages}`);
    console.log(`   📁 Images in files: ${tripsWithFileImages}`);
    
    console.log("\n🎉 IMAGES RESTORED SUCCESSFULLY!");
    
  } catch (err) {
    console.error("\n❌ Error:", err.message);
    console.error(err.stack);
  } finally {
    await mongoose.connection.close();
    console.log("\n🔌 Database connection closed");
    process.exit(0);
  }
}

// تأكيد قبل التنفيذ
console.log("⚠️ This script will restore images from the latest backup.");
console.log("\nPress ENTER to continue or Ctrl+C to cancel...");

process.stdin.once('data', () => {
  restoreImages();
});
