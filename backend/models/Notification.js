// backend/models/Notification.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['new_trip', 'trip_reviewed', 'system', 'alert'], default: 'new_trip' },
  
  // المستخدم المستهدف
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  targetRole: { type: String, enum: ['admin', 'gps', 'employee', 'all'], default: 'all' },
  
  // البيانات المرتبطة
  relatedTripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' },
  relatedStationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Station' },
  
  // حالة الإشعار
  isRead: { type: Boolean, default: false },
  readBy: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: Date.now }
  }],
  
  // من قام بالمراجعة (لموظف GPS)
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  reviewNotes: { type: String },
  
  // معلومات إضافية
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);