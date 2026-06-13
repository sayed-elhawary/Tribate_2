const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const MONGO_URI = "mongodb://127.0.0.1:27018/nilemix";   // ← تم التعديل لـ 27018

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function clearDatabase() {
  console.log("⚠️⚠️⚠️  تحذير خطير ⚠️⚠️⚠️");
  console.log("هذا السكريبت سيحذف كل البيانات في قاعدة nilemix (Docker)");

  rl.question('\n🔴 اكتب "DELETE ALL" عشان تؤكد: ', async (answer) => {
    if (answer.trim() !== "DELETE ALL") {
      console.log("❌ تم إلغاء العملية.");
      rl.close();
      return;
    }

    console.log("\n🔄 Connecting to MongoDB (port 27018)...");
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db;
    console.log("✅ MongoDB Connected");

    const collections = await db.listCollections().toArray();
    console.log(`📋 Found ${collections.length} collections`);

    if (collections.length === 0) {
      console.log("🟡 القاعدة فاضية بالفعل.");
    } else {
      for (let col of collections) {
        const result = await db.collection(col.name).deleteMany({});
        console.log(`🗑️ Cleared: ${col.name} (${result.deletedCount} documents)`);
      }
    }

    const uploadsPath = path.join(__dirname, "uploads");
    if (fs.existsSync(uploadsPath)) {
      const ans = await new Promise(r => rl.question('\n🗑️ مسح uploads؟ (نعم/لا): ', r));
      if (['نعم','yes','y'].includes(ans.toLowerCase())) {
        fs.rmSync(uploadsPath, { recursive: true, force: true });
        console.log("✅ uploads deleted");
      }
    }

    console.log("\n🎉 Database cleared successfully!");
    rl.close();
    await mongoose.connection.close();
    process.exit(0);
  });
}

clearDatabase();
