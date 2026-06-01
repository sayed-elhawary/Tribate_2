// models/Trip.js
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
  
  mixerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mixer'
  },
  
  truckCode: {
    type: String,
    required: [true, 'كود العربية مطلوب'],
    trim: true,
    uppercase: true
  },
  
  // كود الموظف المسجل (الذي قام بتسجيل التربة)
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
  
  // ========== حقول السائق الجديدة ==========
  // كود السائق (يتم إدخاله يدوياً)
  driverCode: {
    type: String,
    trim: true,
    default: ''
  },
  
  // اسم السائق (يتم جلبه تلقائياً من قاعدة البيانات)
  driverName: {
    type: String,
    trim: true,
    default: ''
  },
  
  // كمية الحمولة بالمتر المكعب
  loadMeters: {
    type: Number,
    required: [true, 'كمية الحمولة مطلوبة'],
    min: [0.1, 'الكمية يجب أن تكون أكبر من 0']
  },
  
  // موقع الصبة
  pourLocation: {
    type: String,
    required: [true, 'موقع الصبة مطلوب'],
    trim: true
  },
  
  // ملاحظات إضافية
  notes: {
    type: String,
    trim: true
  },
  
  // رابط الصورة (إذا تم رفعها على سيرفر)
  imageUrl: {
    type: String,
    trim: true
  },
  
  // بيانات الصورة بتنسيق Base64
  imageData: {
    type: String,
    trim: true
  },
  
  // ========== حقول المراجعة ==========
  // حالة التربة: pending = تحت المراجعة, reviewed = تمت المراجعة
  status: {
    type: String,
    enum: ['pending', 'reviewed'],
    default: 'pending'
  },
  
  // الشخص الذي قام بالمراجعة (مشرف GPS أو مدير) - ObjectId للـ reference
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  // ✅ اسم المراجع محفوظ كـ String مباشرة في الـ document
  // هذا يضمن ظهور الاسم دائماً حتى لو تم تغيير بيانات المستخدم لاحقاً
  reviewedByName: {
    type: String,
    trim: true,
    default: ''
  },

  // ✅ دور المراجع (admin أو gps) - لمعرفة من راجع التربة
  reviewedByRole: {
    type: String,
    trim: true,
    default: ''
  },
  
  // تاريخ ووقت المراجعة
  reviewedAt: {
    type: Date,
    default: null
  },
  
  // ملاحظات المراجعة (يدخلها المشرف)
  reviewNotes: {
    type: String,
    trim: true,
    default: ''
  },
  
  // المستخدم الذي أنشأ التربة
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

// دالة للحصول على الوقت المحلي لمصر (UTC+2)
tripSchema.pre('save', function(next) {
  const now = new Date();
  const egyptTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  
  if (!this.createdAt) {
    this.createdAt = egyptTime;
    this.updatedAt = egyptTime;
  } else {
    this.updatedAt = egyptTime;
  }
  
  // إذا تمت المراجعة و reviewedAt غير موجود، نضيف الوقت الحالي
  if (this.status === 'reviewed' && !this.reviewedAt && this.isModified('status')) {
    this.reviewedAt = egyptTime;
  }
  
  next();
});

// إضافة indices لتحسين الأداء
tripSchema.index({ stationId: 1 });
tripSchema.index({ employeeCode: 1 });
tripSchema.index({ driverCode: 1 });
tripSchema.index({ createdAt: -1 });
tripSchema.index({ mixerId: 1 });
tripSchema.index({ status: 1 });
tripSchema.index({ reviewedBy: 1 });
tripSchema.index({ status: 1, createdAt: -1 }); // للبحث عن التربات pending

// ========== دوال Static ==========

// دالة لجلب إجمالي الكمية لمحطة معينة
tripSchema.statics.getTotalByStation = async function(stationId, startDate, endDate) {
  const query = { stationId };
  if (startDate) query.createdAt = { $gte: startDate };
  if (endDate) query.createdAt = { ...query.createdAt, $lte: endDate };
  
  const result = await this.aggregate([
    { $match: query },
    { $group: { _id: null, total: { $sum: '$loadMeters' } } }
  ]);
  
  return result[0]?.total || 0;
};

// دالة لجلب إجمالي الكمية لسائق معين
tripSchema.statics.getTotalByDriver = async function(driverCode, startDate, endDate) {
  const query = { driverCode };
  if (startDate) query.createdAt = { $gte: startDate };
  if (endDate) query.createdAt = { ...query.createdAt, $lte: endDate };
  
  const result = await this.aggregate([
    { $match: query },
    { $group: { _id: null, total: { $sum: '$loadMeters' } } }
  ]);
  
  return result[0]?.total || 0;
};

// دالة لجلب التربات التي تحتاج مراجعة
tripSchema.statics.getPendingReviews = async function(stationId = null) {
  const query = { status: 'pending' };
  if (stationId && mongoose.Types.ObjectId.isValid(stationId)) {
    query.stationId = stationId;
  }
  
  return this.find(query)
    .populate('stationId', 'name')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });
};

// دالة لجلب التربات التي تمت مراجعتها
tripSchema.statics.getReviewedTrips = async function(stationId = null, limit = 100) {
  const query = { status: 'reviewed' };
  if (stationId && mongoose.Types.ObjectId.isValid(stationId)) {
    query.stationId = stationId;
  }
  
  return this.find(query)
    .populate('stationId', 'name')
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// دالة لتحديث حالة التربة إلى reviewed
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

// دالة للتحقق مما إذا كانت التربة قد تمت مراجعتها
tripSchema.methods.isReviewed = function() {
  return this.status === 'reviewed';
};

// دالة للتحقق مما إذا كانت التربة تحتاج مراجعة
tripSchema.methods.isPending = function() {
  return this.status === 'pending';
};

// ========== Virtuals ==========

// اسم المراجع (للعرض السهل)
tripSchema.virtual('reviewerName').get(function() {
  return this.reviewedByName || this.reviewedBy?.name || 'غير محدد';
});

// تاريخ المراجعة بتنسيق عربي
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

// تاريخ الإنشاء بتنسيق عربي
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

// نص حالة التربة (للعرض)
tripSchema.virtual('statusText').get(function() {
  return this.status === 'pending' ? '⏳ تحت المراجعة' : '✅ تمت المراجعة';
});

// لون حالة التربة
tripSchema.virtual('statusColor').get(function() {
  return this.status === 'pending' ? '#f59e0b' : '#10b981';
});

// ========== تحديث toJSON ==========
tripSchema.set('toJSON', { virtuals: true });
tripSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Trip', tripSchema);