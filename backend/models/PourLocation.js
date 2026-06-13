// backend/models/PourLocation.js
const mongoose = require('mongoose');

const pourLocationSchema = new mongoose.Schema({
  // اسم موقع الصبة
  name: {
    type: String,
    required: [true, 'اسم موقع الصبة مطلوب'],
    trim: true
  },

  // المحطة التابع لها هذا الموقع
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: [true, 'المحطة مطلوبة']
  },

  // اسم المحطة (نسخة احتياطية للعرض السريع)
  stationName: {
    type: String,
    trim: true
  },

  // العنوان التفصيلي (اختياري)
  address: {
    type: String,
    trim: true
  },

  // إحداثيات GPS (اختياري)
  gpsCoordinates: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null }
  },

  // ملاحظات إضافية
  notes: {
    type: String,
    trim: true
  },

  // هل الموقع نشط
  isActive: {
    type: Boolean,
    default: true
  },

  // من قام بإنشاء الموقع
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // من قام بآخر تعديل
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }

}, {
  timestamps: {
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  }
});

// دالة لحفظ الوقت بمصر
pourLocationSchema.pre('save', function(next) {
  const now = new Date();
  const egyptTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  
  if (!this.createdAt) {
    this.createdAt = egyptTime;
  }
  this.updatedAt = egyptTime;
  next();
});

// جلب اسم المحطة قبل الحفظ
pourLocationSchema.pre('save', async function(next) {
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

// إضافة فهارس
pourLocationSchema.index({ stationId: 1 });
pourLocationSchema.index({ name: 1 });
pourLocationSchema.index({ stationId: 1, name: 1 }, { unique: true });

// دالة static لجلب مواقع محطة معينة
pourLocationSchema.statics.getByStation = function(stationId) {
  return this.find({ stationId, isActive: true })
    .sort({ name: 1 })
    .select('name address notes gpsCoordinates');
};

// دالة static لجلب جميع المواقع النشطة
pourLocationSchema.statics.getActiveLocations = function(stationId = null) {
  const query = { isActive: true };
  if (stationId && mongoose.Types.ObjectId.isValid(stationId)) {
    query.stationId = stationId;
  }
  return this.find(query)
    .populate('stationId', 'name')
    .sort({ name: 1 });
};

module.exports = mongoose.model('PourLocation', pourLocationSchema);
