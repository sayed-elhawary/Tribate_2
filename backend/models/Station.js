// models/Station.js
const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'اسم المحطة مطلوب'],
    unique: true,
    trim: true
  },
  
  code: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  
  address: {
    type: String,
    trim: true
  },
  
  phone: {
    type: String,
    trim: true
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  notes: {
    type: String,
    trim: true
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
  
}, { 
  timestamps: { 
    createdAt: 'createdAt', 
    updatedAt: 'updatedAt' 
  } 
});

stationSchema.pre('save', function(next) {
  if (!this.createdAt) {
    const now = new Date();
    this.createdAt = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  }
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  next();
});

stationSchema.index({ name: 1 });
stationSchema.index({ code: 1 });
stationSchema.index({ isActive: 1 });

stationSchema.statics.findActive = function() {
  return this.find({ isActive: true });
};

module.exports = mongoose.model('Station', stationSchema);