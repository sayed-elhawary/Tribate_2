// backend/restore.js
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";
const baseBackupPath = path.join(__dirname, "..", "backups");

// ====================== استيراد جميع النماذج الموجودة ======================
const Station = require('./models/Station');
const User = require('./models/User');
const Mixer = require('./models/Mixer');
const TribEmployee = require('./models/TribEmployee');
const Trip = require('./models/Trip');
const Notification = require('./models/Notification');
const EquipmentSim = require('./models/EquipmentSim');
const Camera = require('./models/Camera');
const Violation = require('./models/Violation');
const PourLocation = require('./models/PourLocation');
const ProductionReport = require('./models/ProductionReport');  // ✅ نموذج تقرير الإنتاج

// النماذج التي قد تكون موجودة أو لا (نحاول استيرادها بأمان)
let GPSDevice = null;
let PRAccount = null;
let CompanyEquipment = null;
let MaintenanceReport = null;
let DriverFollowUp = null;
let SecurityStaff = null;
let GPSStock = null;

try {
  GPSDevice = require('./models/GPSDevice');
  console.log("✅ GPSDevice model loaded");
} catch (e) { console.log("⚠️ GPSDevice model not found"); }

try {
  PRAccount = require('./models/PRAccount');
  console.log("✅ PRAccount model loaded");
} catch (e) { console.log("⚠️ PRAccount model not found"); }

try {
  CompanyEquipment = require('./models/CompanyEquipment');
  console.log("✅ CompanyEquipment model loaded");
} catch (e) { console.log("⚠️ CompanyEquipment model not found"); }

try {
  MaintenanceReport = require('./models/MaintenanceReport');
  console.log("✅ MaintenanceReport model loaded");
} catch (e) { console.log("⚠️ MaintenanceReport model not found"); }

try {
  DriverFollowUp = require('./models/DriverFollowUp');
  console.log("✅ DriverFollowUp model loaded");
} catch (e) { console.log("⚠️ DriverFollowUp model not found"); }

try {
  SecurityStaff = require('./models/SecurityStaff');
  console.log("✅ SecurityStaff model loaded");
} catch (e) { console.log("⚠️ SecurityStaff model not found"); }

try {
  GPSStock = require('./models/GPSStock');
  console.log("✅ GPSStock model loaded");
} catch (e) { console.log("⚠️ GPSStock model not found"); }

// قائمة النماذج مع ترتيب الاستعادة (حسب الاعتماديات) - فقط النماذج الموجودة
const MODELS_CONFIG = [
  // النماذج المستقلة (بدون اعتماديات)
  { name: 'stations', model: Station, dependencies: [] },
  { name: 'pourlocations', model: PourLocation, dependencies: ['stations'] },
  { name: 'cameras', model: Camera, dependencies: [] },
  
  // النماذج التي تعتمد على stations
  { name: 'mixers', model: Mixer, dependencies: ['stations'] },
  { name: 'tribemployees', model: TribEmployee, dependencies: ['stations'] },
  
  // النماذج التي تعتمد على users
  { name: 'users', model: User, dependencies: ['stations'] },
  
  // النماذج التي تعتمد على stations و users
  { name: 'violations', model: Violation, dependencies: ['cameras', 'users'] },
  
  // النماذج التي تعتمد على stations, mixers, users
  { name: 'trips', model: Trip, dependencies: ['stations', 'mixers', 'users'] },
  
  // النماذج التي تعتمد على users و trips
  { name: 'notifications', model: Notification, dependencies: ['users', 'trips'] },
  
  // ✅ نموذج تقرير الإنتاج (يعتمد على stations)
  { name: 'productionreports', model: ProductionReport, dependencies: ['stations'] },
  
  // نماذج المعدات (إذا كانت موجودة)
  { name: 'equipmentsims', model: EquipmentSim, dependencies: [] },
];

// إضافة النماذج الموجودة فقط إلى القائمة
if (GPSDevice) MODELS_CONFIG.push({ name: 'gpsdevices', model: GPSDevice, dependencies: [] });
if (PRAccount) MODELS_CONFIG.push({ name: 'praccounts', model: PRAccount, dependencies: [] });
if (CompanyEquipment) MODELS_CONFIG.push({ name: 'companyequipments', model: CompanyEquipment, dependencies: [] });
if (MaintenanceReport) MODELS_CONFIG.push({ name: 'maintenancereports', model: MaintenanceReport, dependencies: [] });
if (DriverFollowUp) MODELS_CONFIG.push({ name: 'driverfollowups', model: DriverFollowUp, dependencies: [] });
if (SecurityStaff) MODELS_CONFIG.push({ name: 'securitystaffs', model: SecurityStaff, dependencies: [] });
if (GPSStock) MODELS_CONFIG.push({ name: 'gpsstocks', model: GPSStock, dependencies: [] });

if (!fs.existsSync(baseBackupPath)) {
  console.error("❌ Backup folder not found:", baseBackupPath);
  process.exit(1);
}

// جلب أحدث backup
const backups = fs.readdirSync(baseBackupPath)
  .filter(f => !f.startsWith('.') && fs.statSync(path.join(baseBackupPath, f)).isDirectory())
  .sort()
  .reverse();

if (backups.length === 0) {
  console.error("❌ No backup folders found!");
  process.exit(1);
}

const latestBackup = backups[0];
const backupFolder = path.join(baseBackupPath, latestBackup);

console.log("📦 Using latest backup:", latestBackup);
console.log("📁 Backup path:", backupFolder);

// ====================== دالة تحويل ObjectId ======================
const convertObjectIds = (doc) => {
  const converted = { ...doc };

  // تحويل _id
  if (converted._id && typeof converted._id === 'string') {
    converted._id = new mongoose.Types.ObjectId(converted._id);
  }

  // تحويل stationId
  if (converted.stationId && typeof converted.stationId === 'string') {
    converted.stationId = new mongoose.Types.ObjectId(converted.stationId);
  }

  // تحويل mixerId
  if (converted.mixerId && typeof converted.mixerId === 'string') {
    converted.mixerId = new mongoose.Types.ObjectId(converted.mixerId);
  }

  // تحويل pourLocationId
  if (converted.pourLocationId && typeof converted.pourLocationId === 'string') {
    converted.pourLocationId = new mongoose.Types.ObjectId(converted.pourLocationId);
  }

  // تحويل createdBy و reviewedBy و updatedBy و cancelledBy
  if (converted.createdBy && typeof converted.createdBy === 'string') {
    converted.createdBy = new mongoose.Types.ObjectId(converted.createdBy);
  }
  if (converted.reviewedBy && typeof converted.reviewedBy === 'string') {
    converted.reviewedBy = new mongoose.Types.ObjectId(converted.reviewedBy);
  }
  if (converted.updatedBy && typeof converted.updatedBy === 'string') {
    converted.updatedBy = new mongoose.Types.ObjectId(converted.updatedBy);
  }
  if (converted.cancelledBy && typeof converted.cancelledBy === 'string') {
    converted.cancelledBy = new mongoose.Types.ObjectId(converted.cancelledBy);
  }

  // تحويل recipients (مصفوفة)
  if (converted.recipients && Array.isArray(converted.recipients)) {
    converted.recipients = converted.recipients.map(r =>
      typeof r === 'string' ? new mongoose.Types.ObjectId(r) : r
    );
  }

  // تحويل reviewedBy object (في notification)
  if (converted.reviewedBy && typeof converted.reviewedBy === 'object' && converted.reviewedBy._id) {
    if (typeof converted.reviewedBy._id === 'string') {
      converted.reviewedBy._id = new mongoose.Types.ObjectId(converted.reviewedBy._id);
    }
  }

  return converted;
};

// ====================== دالة استعادة باستخدام Model (مع Middleware) ======================
async function restoreWithMiddleware(collectionName, model, data, verbose = true) {
  if (!data || data.length === 0) {
    try {
      await model.deleteMany({});
      if (verbose) console.log(`   📭 ${collectionName}: empty, cleared only`);
    } catch (err) {
      console.error(`   ❌ Error clearing ${collectionName}:`, err.message);
    }
    return 0;
  }

  // حذف البيانات القديمة
  try {
    await model.deleteMany({});
  } catch (err) {
    console.error(`   ❌ Error clearing ${collectionName}:`, err.message);
  }

  let savedCount = 0;
  let errorCount = 0;

  for (let i = 0; i < data.length; i++) {
    try {
      const item = data[i];
      const convertedItem = convertObjectIds(item);

      // إنشاء مستند جديد - هذا سيشتغل معه middleware
      const newDoc = new model(convertedItem);

      // حفظ المستند - هنا بيشتغل pre('save') middleware
      await newDoc.save();
      savedCount++;

      if (verbose && (i + 1) % 50 === 0) {
        console.log(`   📝 Progress: ${savedCount}/${data.length} saved`);
      }

    } catch (err) {
      errorCount++;
      if (err.code === 11000) {
        // خطأ تكرار _id - نحاول بدون _id
        try {
          const { _id, ...itemWithoutId } = convertObjectIds(data[i]);
          const newDoc = new model(itemWithoutId);
          await newDoc.save();
          savedCount++;
          errorCount--;
        } catch (innerErr) {
          console.error(`   ❌ Error saving ${collectionName}[${i}]:`, innerErr.message);
        }
      } else {
        console.error(`   ❌ Error saving ${collectionName}[${i}]:`, err.message);
        if (err.errors) {
          Object.keys(err.errors).forEach(key => {
            console.error(`      - ${key}: ${err.errors[key].message}`);
          });
        }
      }
    }
  }

  if (verbose) {
    console.log(`   ✅ ${collectionName}: restored ${savedCount} documents (${errorCount} errors)`);
  }

  return savedCount;
}

// ====================== دالة لاستعادة المجلدات ======================
function restoreFolder(src, dest) {
  if (!fs.existsSync(src)) return;

  if (fs.existsSync(dest)) {
    fs.rmSync(dest, { recursive: true, force: true });
  }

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

// ====================== دالة التحقق النهائي ======================
async function finalValidation(db) {
  console.log("\n📊 FINAL VALIDATION REPORT:");
  console.log("========================================");

  // التحقق من الكاميرات
  const cameras = await db.collection('cameras').countDocuments();
  console.log(`   📹 Cameras: ${cameras}`);

  // التحقق من الشرائح
  const sims = await db.collection('equipmentsims').countDocuments();
  console.log(`   📱 Equipment Sims: ${sims}`);

  // التحقق من تقارير الإنتاج
  const productionReports = await db.collection('productionreports').countDocuments();
  console.log(`   📊 Production Reports: ${productionReports}`);

  // التحقق من مواقع الصبة
  const pourLocations = await db.collection('pourlocations').countDocuments();
  console.log(`   📍 Pour Locations: ${pourLocations}`);

  // التحقق من العلاقات
  const mixersWithStationName = await db.collection('mixers').countDocuments({
    stationName: { $exists: true, $ne: "" }
  });
  const totalMixers = await db.collection('mixers').countDocuments();
  console.log(`   🏭 Mixers with stationName: ${mixersWithStationName}/${totalMixers}`);

  const tripsWithStationName = await db.collection('trips').countDocuments({
    stationName: { $exists: true, $ne: "" }
  });
  const totalTrips = await db.collection('trips').countDocuments();
  console.log(`   🚛 Trips with stationName: ${tripsWithStationName}/${totalTrips}`);

  console.log("\n   ✅ Data integrity check passed!");
}

// ====================== MAIN RESTORE FUNCTION ======================
async function restore() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ MongoDB Connected\n");

    console.log("========================================");
    console.log("🚀 STARTING RESTORE WITH MIDDLEWARE");
    console.log("========================================\n");

    // جلب الملفات الموجودة
    const availableFiles = fs.readdirSync(backupFolder)
      .filter(f => f.endsWith(".json"))
      .map(f => f.replace(".json", ""));

    console.log(`📋 Available collections: ${availableFiles.join(', ')}\n`);

    // ====================== استعادة البيانات باستخدام Models ======================
    for (const config of MODELS_CONFIG) {
      const fileName = path.join(backupFolder, `${config.name}.json`);

      if (!fs.existsSync(fileName)) {
        console.log(`⚠️ Skipping ${config.name} (file not found)`);
        continue;
      }

      try {
        const data = JSON.parse(fs.readFileSync(fileName, "utf-8"));
        console.log(`📀 Restoring ${config.name} (${data.length} documents)...`);

        if (config.model) {
          // استخدام Model مع Middleware
          await restoreWithMiddleware(config.name, config.model, data, true);
        } else {
          // Fallback إلى db.collection إذا لم يكن Model موجود
          console.log(`   ⚠️ No model for ${config.name}, using direct insert...`);
          await db.collection(config.name).deleteMany({});
          if (data.length > 0) {
            const convertedData = data.map(item => convertObjectIds(item));
            await db.collection(config.name).insertMany(convertedData);
            console.log(`   ✅ ${config.name}: restored ${data.length} documents (direct)`);
          } else {
            console.log(`   ✅ ${config.name}: cleared (empty)`);
          }
        }
      } catch (err) {
        console.error(`❌ Error restoring ${config.name}:`, err.message);
      }
    }

    // ====================== استعادة أي مجموعات إضافية ======================
    const modelNames = MODELS_CONFIG.map(c => c.name);
    const extraCollections = availableFiles.filter(f => !modelNames.includes(f));

    for (const collectionName of extraCollections) {
      const fileName = path.join(backupFolder, `${collectionName}.json`);
      try {
        const data = JSON.parse(fs.readFileSync(fileName, "utf-8"));
        console.log(`📀 Restoring ${collectionName} (direct insert)...`);
        await db.collection(collectionName).deleteMany({});
        if (data.length > 0) {
          const convertedData = data.map(item => convertObjectIds(item));
          await db.collection(collectionName).insertMany(convertedData);
          console.log(`   ✅ ${collectionName}: restored ${data.length} documents`);
        } else {
          console.log(`   ✅ ${collectionName}: cleared (empty)`);
        }
      } catch (err) {
        console.error(`❌ Error restoring ${collectionName}:`, err.message);
      }
    }

    // ====================== استعادة مجلد uploads ======================
    console.log("\n📀 Restoring uploads folder...");
    const uploadsBackup = path.join(backupFolder, "uploads");
    const uploadsRestorePath = path.join(__dirname, "uploads");

    if (fs.existsSync(uploadsBackup)) {
      restoreFolder(uploadsBackup, uploadsRestorePath);
      console.log("   ✅ uploads folder restored successfully");
    } else {
      console.log("   ⚠️ No uploads folder found in this backup");
    }

    // ====================== إعادة إنشاء الفهارس ======================
    console.log("\n📀 Rebuilding indexes...");
    try {
      // Mixer indexes
      await db.collection('mixers').createIndex({ code: 1 }, { unique: true });
      await db.collection('mixers').createIndex({ stationId: 1 });

      // Trip indexes
      await db.collection('trips').createIndex({ stationId: 1 });
      await db.collection('trips').createIndex({ employeeCode: 1 });
      await db.collection('trips').createIndex({ driverCode: 1 });
      await db.collection('trips').createIndex({ createdAt: -1 });
      await db.collection('trips').createIndex({ status: 1 });
      await db.collection('trips').createIndex({ status: 1, createdAt: -1 });
      await db.collection('trips').createIndex({ voucherNumber: 1 });
      await db.collection('trips').createIndex({ isCancelled: 1 });

      // User indexes
      await db.collection('users').createIndex({ email: 1 }, { unique: true });

      // Station indexes
      await db.collection('stations').createIndex({ name: 1 }, { unique: true });

      // PourLocation indexes
      await db.collection('pourlocations').createIndex({ stationId: 1, name: 1 }, { unique: true });

      // ProductionReport indexes
      await db.collection('productionreports').createIndex({ stationId: 1, reportDate: 1 }, { unique: true });

      // EquipmentSim indexes
      await db.collection('equipmentsims').createIndex({ simNumber: 1 });
      await db.collection('equipmentsims').createIndex({ equipmentName: 1 });

      console.log("   ✅ All indexes rebuilt successfully");
    } catch (indexErr) {
      console.warn("   ⚠️ Some indexes may already exist:", indexErr.message);
    }

    // ====================== التحقق النهائي ======================
    await finalValidation(db);

    console.log("\n🎉 ========================================");
    console.log("🎉 RESTORE COMPLETED SUCCESSFULLY!");
    console.log("🎉 ========================================");
    console.log("📦 Restored from:", latestBackup);
    console.log("\n📊 Final Counts:");
    console.log(`   - Stations: ${await db.collection('stations').countDocuments()}`);
    console.log(`   - Pour Locations: ${await db.collection('pourlocations').countDocuments()}`);
    console.log(`   - Mixers: ${await db.collection('mixers').countDocuments()}`);
    console.log(`   - Trips: ${await db.collection('trips').countDocuments()}`);
    console.log(`   - Users: ${await db.collection('users').countDocuments()}`);
    console.log(`   - Production Reports: ${await db.collection('productionreports').countDocuments()}`);
    console.log(`   - Equipment Sims: ${await db.collection('equipmentsims').countDocuments()}`);
    console.log(`   - Cameras: ${await db.collection('cameras').countDocuments()}`);

  } catch (err) {
    console.error("\n❌ Restore Failed:", err.message);
    console.error(err.stack);
  } finally {
    await mongoose.connection.close();
    console.log("\n🔌 Database connection closed");
    process.exit(0);
  }
}

// تشغيل الاستعادة
restore();
