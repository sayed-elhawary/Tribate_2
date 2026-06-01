// models/Mixer.js
const mongoose = require('mongoose');

const mixerSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'كود الخلاطة مطلوب'],
    unique: true,
    trim: true,
    uppercase: true
  },
  
  name: {
    type: String,
    trim: true
  },
  
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: [true, 'المحطة مطلوبة']
  },
  
  stationName: {
    type: String,
    trim: true
  },
  
  type: {
    type: String,
    enum: ['mobile', 'stationary'],
    default: 'mobile'
  },
  
  capacity: {
    type: Number,
    default: 0
  },
  
  isActive: {
    type: Boolean,
    default: true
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

mixerSchema.pre('save', function(next) {
  if (!this.createdAt) {
    const now = new Date();
    this.createdAt = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  }
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  next();
});

mixerSchema.pre('save', async function(next) {
  if (this.stationId && !this.stationName) {
    try {
      const Station = mongoose.model('Station');
      const station = await Station.findById(this.stationId);
      if (station) {
        this.stationName = station.name;
      }
    } catch (err) {
      console.error('Error populating station name:', err);
    }
  }
  next();
});

mixerSchema.index({ code: 1 });
mixerSchema.index({ stationId: 1 });

module.exports = mongoose.model('Mixer', mixerSchema);