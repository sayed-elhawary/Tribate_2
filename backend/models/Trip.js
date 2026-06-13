// backend/models/Trip.js
const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: [true, 'المحطة مطلوبة']
  },

  stationName: {
    type: String,
    trim: true
  },

  // معرف الخلاطة (قد يكون null إذا تم حذف الخلاطة لاحقاً)
  mixerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mixer',
    default: null
  },

  truckCode: {
    type: String,
    required: [true, 'كود العربية مطلوب'],
    trim: true,
    uppercase: true
  },

  // نسخة احتياطية من اسم الخلاطة (لا تتأثر بحذف الخلاطة من جدول الخلاطات)
  mixerName: {
    type: String,
    trim: true,
    default: ''
  },

  // كود الموظف المسجل
  employeeCode: {
    type: String,
    required: [true, 'كود الموظف مطلوب'],
    trim: true
  },

  // اسم الموظف المسجل
  employeeName: {
    type: String,
    trim: true
  },

  // كود السائق
  driverCode: {
    type: String,
    trim: true,
    default: ''
  },

  // اسم السائق
  driverName: {
    type: String,
    trim: true,
    default: ''
  },

  // كمية الحمولة
  loadMeters: {
    type: Number,
    required: [true, 'كمية الحمولة مطلوبة'],
    min: [0.1, 'الكمية يجب أن تكون أكبر من 0']
  },

  // رقم البون
  voucherNumber: {
    type: String,
    required: [true, 'رقم البون مطلوب'],
    trim: true,
    uppercase: true,
    index: true
  },

  // موقع الصبة
  pourLocationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PourLocation',
    default: null
  },

  // موقع الصبة (نص - نسخة احتياطية)
  pourLocation: {
    type: String,
    required: [true, 'موقع الصبة مطلوب'],
    trim: true
  },

  // عنوان تفصيلي إضافي
  pourLocationDetail: {
    type: String,
    trim: true,
    default: ''
  },

  // ملاحظات إضافية
  notes: {
    type: String,
    trim: true
  },

  // مسار الصورة المخزنة في الملف (للصور الجديدة)
  imagePath: {
    type: String,
    trim: true,
    default: null
  },

  // رابط الصورة (للبيانات القديمة)
  imageUrl: {
    type: String,
    trim: true,
    default: null
  },

  // بيانات الصورة Base64 (للبيانات القديمة فقط)
  imageData: {
    type: String,
    trim: true,
    default: null
  },

  // حالة التربة
  status: {
    type: String,
    enum: ['pending', 'reviewed'],
    default: 'pending'
  },

  // حالة الإلغاء
  isCancelled: {
    type: Boolean,
    default: false
  },

  // من قام بالإلغاء
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  // تاريخ الإلغاء
  cancelledAt: {
    type: Date,
    default: null
  },

  // سبب الإلغاء
  cancelReason: {
    type: String,
    trim: true,
    default: ''
  },

  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  reviewedByName: {
    type: String,
    trim: true,
    default: ''
  },

  reviewedByRole: {
    type: String,
    trim: true,
    default: ''
  },

  reviewedAt: {
    type: Date,
    default: null
  },

  reviewNotes: {
    type: String,
    trim: true,
    default: ''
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

// دالة الوقت المصري
tripSchema.pre('save', function(next) {
  const now = new Date();
  const egyptTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));

  if (!this.createdAt) {
    this.createdAt = egyptTime;
    this.updatedAt = egyptTime;
  } else {
    this.updatedAt = egyptTime;
  }

  if (this.status === 'reviewed' && !this.reviewedAt && this.isModified('status')) {
    this.reviewedAt = egyptTime;
  }

  next();
});

// إضافة indices
tripSchema.index({ stationId: 1 });
tripSchema.index({ employeeCode: 1 });
tripSchema.index({ driverCode: 1 });
tripSchema.index({ createdAt: -1 });
tripSchema.index({ mixerId: 1 });
tripSchema.index({ status: 1 });
tripSchema.index({ pourLocationId: 1 });
tripSchema.index({ voucherNumber: 1 });
tripSchema.index({ stationId: 1, voucherNumber: 1 });
tripSchema.index({ isCancelled: 1 });
tripSchema.index({ imagePath: 1 });

// Virtual للحصول على رابط الصورة (يتعامل مع كلا النوعين)
tripSchema.virtual('displayImage').get(function() {
  if (this.imagePath) return this.imagePath;
  if (this.imageUrl) return this.imageUrl;
  if (this.imageData) return this.imageData;
  return null;
});

// Virtual للتحقق من نوع تخزين الصورة
tripSchema.virtual('imageStorageType').get(function() {
  if (this.imagePath) return 'file';
  if (this.imageData) return 'base64';
  if (this.imageUrl) return 'url';
  return 'none';
});

// دوال Static
tripSchema.statics.getTotalByStation = async function(stationId, startDate, endDate, includeCancelled = false) {
  const query = { stationId };
  if (startDate) query.createdAt = { $gte: startDate };
  if (endDate) query.createdAt = { ...query.createdAt, $lte: endDate };
  if (!includeCancelled) query.isCancelled = false;

  const result = await this.aggregate([
    { $match: query },
    { $group: { _id: null, total: { $sum: '$loadMeters' } } }
  ]);

  return result[0]?.total || 0;
};

tripSchema.statics.getTotalByDriver = async function(driverCode, startDate, endDate, includeCancelled = false) {
  const query = { driverCode };
  if (startDate) query.createdAt = { $gte: startDate };
  if (endDate) query.createdAt = { ...query.createdAt, $lte: endDate };
  if (!includeCancelled) query.isCancelled = false;

  const result = await this.aggregate([
    { $match: query },
    { $group: { _id: null, total: { $sum: '$loadMeters' } } }
  ]);

  return result[0]?.total || 0;
};

tripSchema.statics.getPendingReviews = async function(stationId = null, includeCancelled = false) {
  const query = { status: 'pending' };
  if (stationId && mongoose.Types.ObjectId.isValid(stationId)) {
    query.stationId = stationId;
  }
  if (!includeCancelled) query.isCancelled = false;

  return this.find(query)
    .populate('stationId', 'name')
    .populate('createdBy', 'name email')
    .populate('pourLocationId', 'name address')
    .sort({ createdAt: -1 });
};

tripSchema.statics.getReviewedTrips = async function(stationId = null, limit = 100, includeCancelled = false) {
  const query = { status: 'reviewed' };
  if (stationId && mongoose.Types.ObjectId.isValid(stationId)) {
    query.stationId = stationId;
  }
  if (!includeCancelled) query.isCancelled = false;

  return this.find(query)
    .populate('stationId', 'name')
    .populate('reviewedBy', 'name email')
    .populate('pourLocationId', 'name address')
    .sort({ createdAt: -1 })
    .limit(limit);
};

tripSchema.methods.markAsReviewed = async function(reviewerId, reviewerName = '', reviewerRole = '', notes = '') {
  this.status = 'reviewed';
  this.reviewedBy = reviewerId;
  this.reviewedByName = reviewerName;
  this.reviewedByRole = reviewerRole;
  this.reviewedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  this.reviewNotes = notes;
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  return this.save();
};

tripSchema.methods.cancel = async function(userId, reason = '') {
  this.isCancelled = true;
  this.cancelledBy = userId;
  this.cancelledAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  this.cancelReason = reason;
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  return this.save();
};

tripSchema.methods.restore = async function() {
  this.isCancelled = false;
  this.cancelledBy = null;
  this.cancelledAt = null;
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  return this.save();
};

tripSchema.methods.isReviewed = function() {
  return this.status === 'reviewed';
};

tripSchema.methods.isPending = function() {
  return this.status === 'pending';
};

// Virtuals
tripSchema.virtual('reviewerName').get(function() {
  return this.reviewedByName || this.reviewedBy?.name || 'غير محدد';
});

tripSchema.virtual('reviewedAtFormatted').get(function() {
  if (!this.reviewedAt) return 'لم تتم المراجعة بعد';
  return this.reviewedAt.toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
});

tripSchema.virtual('createdAtFormatted').get(function() {
  if (!this.createdAt) return 'غير محدد';
  return this.createdAt.toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
});

tripSchema.virtual('statusText').get(function() {
  if (this.isCancelled) return '❌ ملغية';
  return this.status === 'pending' ? '⏳ تحت المراجعة' : '✅ تمت المراجعة';
});

tripSchema.virtual('statusColor').get(function() {
  if (this.isCancelled) return '#dc2626';
  return this.status === 'pending' ? '#f59e0b' : '#10b981';
});

// Virtual للحصول على اسم الخلاطة
tripSchema.virtual('displayMixerName').get(function() {
  if (this.mixerName) return this.mixerName;
  if (this.mixerId && this.mixerId.name) return this.mixerId.name;
  return this.truckCode || 'غير محدد';
});

tripSchema.virtual('displayMixerCode').get(function() {
  return this.truckCode || 'غير محدد';
});

tripSchema.set('toJSON', { virtuals: true });
tripSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Trip', tripSchema);
