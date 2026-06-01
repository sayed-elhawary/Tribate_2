// backend/models/Camera.js
const mongoose = require('mongoose');

const cameraSchema = new mongoose.Schema({
  // ===== الحقول الأساسية =====
  location: { 
    type: String, 
    required: true,
    trim: true 
  },
  
  // ===== أنواع الكاميرات =====
  cameraType_mm: { type: Number, default: 0, min: 0 },
  cameraType_4m: { type: Number, default: 0, min: 0 },
  cameraType_5m: { type: Number, default: 0, min: 0 },
  cameraType_6m: { type: Number, default: 0, min: 0 },
  
  // ===== إجمالي الكاميرات =====
  numCameras: { type: Number, default: 0, min: 0 },
  
  // ===== باقي الحقول =====
  stabilizer:    { type: String, trim: true, default: '' },
  usb:           { type: String, trim: true, default: '' },
  inverter:      { type: String, trim: true, default: '' },
  routerType:    { type: String, trim: true, default: '' },
  screenType:    { type: String, trim: true, default: '' },
  switchVoltage: { type: String, trim: true, default: '' },
  switchPorts:   { type: String, enum: ['8', '16', '24', ''], default: '' },
  simNumber:     { type: String, required: true, trim: true },
  simSerial:     { type: String, trim: true, default: '' },
  renewalDate:   { type: Date, required: false },
  notes:         { type: String, trim: true, default: '' },

}, { 
  timestamps: true  // ✅ بيعمل createdAt و updatedAt تلقائياً وبشكل صح
});

// ✅ حساب إجمالي الكاميرات قبل الحفظ
cameraSchema.pre('save', function(next) {
  this.numCameras = 
    (this.cameraType_mm || 0) +
    (this.cameraType_4m || 0) +
    (this.cameraType_5m || 0) +
    (this.cameraType_6m || 0);
  next();
});

// ✅ حساب إجمالي الكاميرات قبل التحديث
cameraSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  if (
    update.cameraType_mm !== undefined || 
    update.cameraType_4m !== undefined || 
    update.cameraType_5m !== undefined || 
    update.cameraType_6m !== undefined
  ) {
    update.numCameras = 
      (update.cameraType_mm || 0) +
      (update.cameraType_4m || 0) +
      (update.cameraType_5m || 0) +
      (update.cameraType_6m || 0);
  }
  next();
});

module.exports = mongoose.model('Camera', cameraSchema);