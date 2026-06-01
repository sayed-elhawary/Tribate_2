// models/TribEmployee.js
const mongoose = require('mongoose');

const tribEmployeeSchema = new mongoose.Schema({
  code: { type: String, trim: true, unique: true, sparse: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, sparse: true },
  password: { type: String },
  stationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true },
  stationName: String,
  role: { type: String, enum: ['employee', 'gps'], default: 'employee' },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { 
  timestamps: { 
    createdAt: 'createdAt', 
    updatedAt: 'updatedAt' 
  } 
});

tribEmployeeSchema.pre('save', function(next) {
  if (!this.createdAt) {
    const now = new Date();
    this.createdAt = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  }
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  next();
});

module.exports = mongoose.model('TribEmployee', tribEmployeeSchema);