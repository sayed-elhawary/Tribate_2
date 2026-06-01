// backend/after-restore.js
// تشغيل هذا الملف بعد كل عملية Restore: node backend/after-restore.js
// يقوم بـ:
// 1. تحويل جميع الـ IDs من String إلى ObjectId
// 2. إنشاء مستخدم أدمن إذا لم يكن موجود
// 3. إنشاء محطة رئيسية إذا لم تكن موجودة
// 4. تحديث جميع العلاقات بين الـ collections

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

// قائمة الـ collections المهمة
const COLLECTIONS = [
  'users', 'stations', 'mixers', 'trips', 'tribemployees',
  'cameras', 'violations', 'clients', 'employees'
];

// ==================== 1. تحويل الـ IDs من String إلى ObjectId ====================
async function fixAllIds() {
  console.log('\n🔧 Step 1: Fixing String IDs to ObjectId...\n');
  
  const db = mongoose.connection.db;
  let totalFixed = 0;

  for (const collectionName of COLLECTIONS) {
    try {
      const collections = await db.listCollections({ name: collectionName }).toArray();
      if (collections.length === 0) {
        console.log(`⚠️ SKIP ${collectionName}: collection not found`);
        continue;
      }

      const collection = db.collection(collectionName);
      const docs = await collection.find({}).toArray();
      
      if (docs.length === 0) {
        console.log(`ℹ️ SKIP ${collectionName}: empty collection`);
        continue;
      }

      let fixed = 0;

      for (const doc of docs) {
        let needsUpdate = false;
        let updateDoc = { ...doc };
        
        // تحويل _id
        if (typeof doc._id === 'string' && mongoose.Types.ObjectId.isValid(doc._id)) {
          updateDoc._id = new mongoose.Types.ObjectId(doc._id);
          needsUpdate = true;
        }
        
        // تحويل stationId
        if (doc.stationId && typeof doc.stationId === 'string' && mongoose.Types.ObjectId.isValid(doc.stationId)) {
          updateDoc.stationId = new mongoose.Types.ObjectId(doc.stationId);
          needsUpdate = true;
        }
        
        // تحويل createdBy
        if (doc.createdBy && typeof doc.createdBy === 'string' && mongoose.Types.ObjectId.isValid(doc.createdBy)) {
          updateDoc.createdBy = new mongoose.Types.ObjectId(doc.createdBy);
          needsUpdate = true;
        }
        
        // تحويل updatedBy
        if (doc.updatedBy && typeof doc.updatedBy === 'string' && mongoose.Types.ObjectId.isValid(doc.updatedBy)) {
          updateDoc.updatedBy = new mongoose.Types.ObjectId(doc.updatedBy);
          needsUpdate = true;
        }
        
        // تحويل mixerId
        if (doc.mixerId && typeof doc.mixerId === 'string' && mongoose.Types.ObjectId.isValid(doc.mixerId)) {
          updateDoc.mixerId = new mongoose.Types.ObjectId(doc.mixerId);
          needsUpdate = true;
        }
        
        // تحويل userId
        if (doc.userId && typeof doc.userId === 'string' && mongoose.Types.ObjectId.isValid(doc.userId)) {
          updateDoc.userId = new mongoose.Types.ObjectId(doc.userId);
          needsUpdate = true;
        }
        
        if (needsUpdate) {
          try {
            await collection.insertOne(updateDoc);
            await collection.deleteOne({ _id: doc._id });
            fixed++;
          } catch (err) {
            console.log(`  ❌ Error in ${collectionName}: ${err.message}`);
          }
        }
      }

      if (fixed > 0) {
        console.log(`✅ ${collectionName}: fixed ${fixed} documents`);
        totalFixed += fixed;
      } else {
        console.log(`ℹ️ ${collectionName}: no string IDs found`);
      }
      
    } catch (err) {
      console.log(`❌ ERROR ${collectionName}: ${err.message}`);
    }
  }
  
  console.log(`\n📊 Total fixed: ${totalFixed} documents`);
  return totalFixed;
}

// ==================== 2. إنشاء مستخدم أدمن ====================
async function createAdminIfNotExists() {
  console.log('\n🔧 Step 2: Creating admin user if not exists...\n');
  
  try {
    const User = mongoose.model('User');
    
    const adminEmail = 'admin@nilemix.com';
    const adminId = '69e8a53974875d363282827e';
    
    // البحث بالـ ID
    let existingAdmin = await User.findById(adminId);
    
    // البحث بالبريد
    if (!existingAdmin) {
      existingAdmin = await User.findOne({ email: adminEmail });
    }
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const admin = new User({
        _id: adminId,
        email: adminEmail,
        password: hashedPassword,
        name: 'مدير النظام',
        role: 'admin',
        isActive: true
      });
      await admin.save();
      console.log('✅ Admin user created successfully!');
      console.log('   Email: admin@nilemix.com');
      console.log('   Password: admin123');
      return true;
    } else {
      console.log('✅ Admin user already exists:', existingAdmin.email);
      return false;
    }
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
    return false;
  }
}

// ==================== 3. إنشاء محطة رئيسية ====================
async function createMainStationIfNotExists() {
  console.log('\n🔧 Step 3: Creating main station if not exists...\n');
  
  try {
    const Station = mongoose.model('Station');
    
    let station = await Station.findOne({ name: 'المحطة الرئيسية' });
    
    if (!station) {
      station = new Station({
        name: 'المحطة الرئيسية',
        code: 'ST001',
        address: 'الموقع الرئيسي',
        isActive: true
      });
      await station.save();
      console.log('✅ Main station created:', station.name);
      console.log('   ID:', station._id);
      return station;
    } else {
      console.log('✅ Main station already exists:', station.name);
      console.log('   ID:', station._id);
      return station;
    }
  } catch (err) {
    console.error('❌ Error creating station:', err.message);
    return null;
  }
}

// ==================== 4. تحديث التربات لربطها بالمحطات ====================
async function fixTripsRelations() {
  console.log('\n🔧 Step 4: Fixing trips relations...\n');
  
  try {
    const Trip = mongoose.model('Trip');
    const Station = mongoose.model('Station');
    
    const trips = await Trip.find({});
    let fixed = 0;
    
    for (const trip of trips) {
      let needsUpdate = false;
      
      // إذا كان stationId موجود ولكن stationName مفقود
      if (trip.stationId && !trip.stationName) {
        const station = await Station.findById(trip.stationId);
        if (station) {
          trip.stationName = station.name;
          needsUpdate = true;
          console.log(`  📝 Fixed trip ${trip._id}: stationName = ${station.name}`);
        }
      }
      
      if (needsUpdate) {
        await trip.save();
        fixed++;
      }
    }
    
    console.log(`✅ Fixed ${fixed} trips relations`);
    return fixed;
  } catch (err) {
    console.error('❌ Error fixing trips:', err.message);
    return 0;
  }
}

// ==================== 5. عرض إحصائيات قاعدة البيانات ====================
async function showDatabaseStats() {
  console.log('\n📊 Final Database Statistics:');
  console.log('====================================');
  
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  
  for (const coll of collections) {
    const collection = db.collection(coll.name);
    const count = await collection.countDocuments();
    const sample = await collection.findOne({});
    
    let idType = 'unknown';
    if (sample && sample._id) {
      idType = sample._id instanceof mongoose.Types.ObjectId ? 'ObjectId' : typeof sample._id;
    }
    
    console.log(`  📁 ${coll.name}: ${count} docs, _id type: ${idType}`);
  }
  console.log('====================================\n');
}

// ==================== 6. التحقق من صحة المحطات ====================
async function verifyStations() {
  console.log('\n🔧 Step 5: Verifying stations...\n');
  
  try {
    const Station = mongoose.model('Station');
    const stations = await Station.find({});
    
    if (stations.length === 0) {
      console.log('⚠️ No stations found! Creating default station...');
      const StationModel = mongoose.model('Station');
      const newStation = new StationModel({
        name: 'المحطة الرئيسية',
        code: 'ST001',
        address: 'الموقع الرئيسي',
        isActive: true
      });
      await newStation.save();
      console.log('✅ Default station created:', newStation.name);
    } else {
      console.log(`✅ Found ${stations.length} stations:`);
      stations.forEach(s => {
        console.log(`   - ${s.name} (ID: ${s._id})`);
      });
    }
    
    return stations;
  } catch (err) {
    console.error('❌ Error verifying stations:', err.message);
    return [];
  }
}

// ==================== الدالة الرئيسية ====================
async function main() {
  console.log('========================================');
  console.log('NileMix - After Restore Fix Script');
  console.log('========================================\n');
  
  // التحقق من وجود MONGO_URI
  if (!process.env.MONGO_URI) {
    console.error('❌ MONGO_URI not found in .env file!');
    process.exit(1);
  }
  
  console.log('🔗 Connecting to MongoDB...');
  
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ Connected to MongoDB!\n');
  } catch (err) {
    console.error('❌ Failed to connect:', err.message);
    process.exit(1);
  }
  
  // 1. تحويل الـ IDs
  await fixAllIds();
  
  // 2. إنشاء مستخدم أدمن
  await createAdminIfNotExists();
  
  // 3. إنشاء محطة رئيسية
  await createMainStationIfNotExists();
  
  // 4. التحقق من المحطات
  await verifyStations();
  
  // 5. إصلاح علاقات التربات
  await fixTripsRelations();
  
  // 6. عرض الإحصائيات النهائية
  await showDatabaseStats();
  
  console.log('========================================');
  console.log('✅ All fixes completed successfully!');
  console.log('========================================');
  console.log('\n📋 You can now:');
  console.log('   1. Login with: admin@nilemix.com / admin123');
  console.log('   2. Start using the Trib Movement system');
  console.log('========================================\n');
  
  await mongoose.disconnect();
  process.exit(0);
}

// تشغيل السكريبت
main().catch(err => {
  console.error('❌ FATAL ERROR:', err.message);
  console.error(err.stack);
  process.exit(1);
});