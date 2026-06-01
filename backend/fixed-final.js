// backend/fixed-final.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");

// ====================== Register All Models ======================
const modelsPath = path.join(__dirname, "models");

require(path.join(modelsPath, "User"));
require(path.join(modelsPath, "Station"));
require(path.join(modelsPath, "Mixer"));
require(path.join(modelsPath, "Trip"));
require(path.join(modelsPath, "TribEmployee"));
require(path.join(modelsPath, "Notification"));
require(path.join(modelsPath, "Camera"));
require(path.join(modelsPath, "Employee"));
require(path.join(modelsPath, "SecurityStaff"));
require(path.join(modelsPath, "MaintenanceReport"));
require(path.join(modelsPath, "StationExecution"));

const MONGO_URI = "mongodb://127.0.0.1:27017/nilemix";

async function fixDatabase() {
  try {
    console.log("=========================================");
    console.log("NileMix - Final Comprehensive Fix (v6 - Stations Focused)");
    console.log("=========================================");

    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
    console.log("✅ Connected to MongoDB!");

    const User = mongoose.model("User");
    const Station = mongoose.model("Station");
    const Mixer = mongoose.model("Mixer");
    const Trip = mongoose.model("Trip");
    const TribEmployee = mongoose.model("TribEmployee");

    // ====================== 1. Admin ======================
    console.log("\n🔧 Checking Admin...");
    let admin = await User.findOne({ email: "admin@nilemix.com" });
    if (!admin) {
      const hashed = await bcrypt.hash("admin123", 10);
      admin = new User({
        _id: new mongoose.Types.ObjectId("69e8a53974875d363282827e"),
        email: "admin@nilemix.com",
        name: "مدير النظام",
        password: hashed,
        role: "admin",
        isActive: true
      });
      await admin.save();
      console.log("✅ Admin Created");
    } else {
      console.log("✅ Admin Exists");
    }

    // ====================== 2. Main Station ======================
    console.log("\n🔧 Checking Main Station...");
    let mainStation = await Station.findOne({ name: "المحطة الرئيسية" });
    if (!mainStation) {
      mainStation = new Station({
        name: "المحطة الرئيسية",
        code: "ST001",
        address: "الموقع الرئيسي",
        isActive: true
      });
      await mainStation.save();
      console.log("✅ Main Station Created");
    } else {
      console.log("✅ Main Station Exists");
    }

    // ====================== 3. Fix String _id (مهم جداً للمحطات) ======================
    console.log("\n🔧 Fixing String _id in ALL collections...");

    const allCollections = [
      "stations", "stationexecutions", "trips", "notifications",
      "driverfollowups", "equipmentsims", "securitystaffs", 
      "maintenancereports", "tribemployees"
    ];

    for (let colName of allCollections) {
      try {
        const collection = mongoose.connection.db.collection(colName);
        const docs = await collection.find({ _id: { $type: "string" } }).toArray();

        if (docs.length > 0) {
          let fixed = 0;
          for (let doc of docs) {
            if (mongoose.Types.ObjectId.isValid(doc._id)) {
              const oldId = doc._id;
              const newId = new mongoose.Types.ObjectId(oldId);

              await collection.deleteOne({ _id: oldId });
              doc._id = newId;
              await collection.insertOne(doc);
              fixed++;
            }
          }
          console.log(`✅ Fixed ${fixed} documents in ${colName}`);
        } else {
          console.log(`ℹ️ No string _id in ${colName}`);
        }
      } catch (err) {
        console.log(`⚠️ Error fixing ${colName}: ${err.message}`);
      }
    }

    // ====================== 4. Fix stationId References ======================
    console.log("\n🔧 Fixing stationId references...");

    const mixers = await Mixer.find({});
    for (let m of mixers) {
      if (typeof m.stationId === 'string' && mongoose.Types.ObjectId.isValid(m.stationId)) {
        m.stationId = new mongoose.Types.ObjectId(m.stationId);
        await m.save();
      }
    }

    const tribs = await TribEmployee.find({});
    for (let t of tribs) {
      if (typeof t.stationId === 'string' && mongoose.Types.ObjectId.isValid(t.stationId)) {
        t.stationId = new mongoose.Types.ObjectId(t.stationId);
        await t.save();
      }
    }

    const tripsList = await Trip.find({});
    for (let t of tripsList) {
      if (typeof t.stationId === 'string' && mongoose.Types.ObjectId.isValid(t.stationId)) {
        t.stationId = new mongoose.Types.ObjectId(t.stationId);
        await t.save();
      }
    }

    console.log("✅ All fixes completed");

    // ====================== Final Stats ======================
    console.log("\n📊 Final Statistics:");
    const statsCollections = ["stations", "mixers", "trips", "stationexecutions", "tribemployees"];
    for (let name of statsCollections) {
      const count = await mongoose.connection.db.collection(name).countDocuments();
      console.log(` 📁 ${name}: ${count} documents`);
    }

    console.log("\n🎉 Fix Completed Successfully!");
    console.log("🔑 Login: admin@nilemix.com / admin123");

  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Connection closed");
  }
}

fixDatabase();