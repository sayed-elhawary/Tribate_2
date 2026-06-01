// backend/fixIds.js
// شغله بعد أي restore: node backend/fixIds.js

const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const COLLECTIONS = [
  'cameras',
  'violations',
  'clientdatas',
  'equipments',
  'housings',
  'securitystaffs',
  'gpsstocks',
  'praccounts',
  'companyequipments',
  'employees',
  'maintenancereports',
  'driverfollowups',
];

async function fixStringIds(collectionName) {
  const db = mongoose.connection.db;
  const collection = db.collection(collectionName);

  const docs = await collection.find({}).toArray();
  let fixed = 0;

  for (const doc of docs) {
    if (typeof doc._id === 'string' && mongoose.Types.ObjectId.isValid(doc._id)) {
      const newId = new mongoose.Types.ObjectId(doc._id);
      const newDoc = { ...doc, _id: newId };

      await collection.insertOne(newDoc);
      await collection.deleteOne({ _id: doc._id });
      fixed++;
    }
  }

  if (fixed > 0) {
    console.log(`✅ ${collectionName}: تم تصليح ${fixed} document`);
  } else {
    console.log(`⏭️  ${collectionName}: لا يوجد IDs تحتاج تصليح`);
  }
}

async function main() {
  console.log('🔄 جاري الاتصال بـ MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ تم الاتصال\n');

  for (const col of COLLECTIONS) {
    try {
      await fixStringIds(col);
    } catch (err) {
      console.log(`⚠️  ${col}: ${err.message}`);
    }
  }

  console.log('\n🎉 تم الانتهاء!');
  await mongoose.disconnect();
  process.exit(0);
}

main().catch(err => {
  console.error('❌ خطأ:', err.message);
  process.exit(1);
});