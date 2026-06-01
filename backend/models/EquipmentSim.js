// models/EquipmentSim.js
const mongoose = require('mongoose');

const equipmentSimSchema = new mongoose.Schema({
  equipmentName: {
    type: String,
    required: [true, 'اسم المعدة مطلوب'],
    trim: true,
    index: true
  },
  location: {
    type: String,
    trim: true,
    default: '',
    index: true
  },
  deviceType: {
    type: String,
    trim: true,
    default: '',
    index: true
  },
  simType: {
    type: String,
    trim: true,
    default: '',
    enum: ['Orange', 'Vodafone', 'Etisalat', 'We', '4G', '5G', 'IoT', ''],
    index: true
  },
  deviceSerial: {
    type: String,
    trim: true,
    default: '',
    index: true,
    sparse: true,
    set: function(v) {
      if (!v || v === '—' || v === '-') return '';
      return v.trim();
    }
  },
  simNumber: {
    type: String,
    trim: true,
    default: '',
    sparse: true,
    index: true,
    set: function(v) {
      if (!v || v === '—' || v === '-') return '';
      // إزالة كل ما ليس رقماً
      const cleaned = String(v).replace(/\D/g, '');
      return cleaned;
    },
    validate: {
      validator: function(v) {
        if (!v) return true;
        return /^[0-9]{10,15}$/.test(v);
      },
      message: 'رقم الشريحة يجب أن يكون أرقاماً فقط بين 10-15 رقم'
    }
  },
  simSerial: {
    type: String,
    trim: true,
    default: '',
    sparse: true,
    index: true,
    uppercase: true,
    set: function(v) {
      if (!v || v === '—' || v === '-') return '';
      return v.trim().toUpperCase();
    }
  },
  packageRenewalDate: {
    type: Date,
    default: null,
    validate: {
      validator: function(v) {
        return v === null || !isNaN(v.getTime());
      },
      message: 'تاريخ تجديد الباقة غير صالح'
    }
  },
  subscriptionRenewalDate: {
    type: Date,
    default: null,
    validate: {
      validator: function(v) {
        return v === null || !isNaN(v.getTime());
      },
      message: 'تاريخ تجديد الاشتراك غير صالح'
    }
  },
  notes: {
    type: String,
    trim: true,
    default: '',
    maxlength: [500, 'الملاحظات لا تتجاوز 500 حرف'],
    set: function(v) {
      if (!v || v === '—' || v === '-') return '';
      return v.trim();
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance', 'expired'],
    default: 'active',
    index: true
  },
  isExpired: {
    type: Boolean,
    default: false
  },
  expiryNotificationSent: {
    type: Boolean,
    default: false
  },
  lastNotificationDate: {
    type: Date,
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// الفهارس المحسنة
equipmentSimSchema.index({ equipmentName: 1, location: 1 });
equipmentSimSchema.index({ simNumber: 1 });
equipmentSimSchema.index({ simSerial: 1 });
equipmentSimSchema.index({ subscriptionRenewalDate: 1 });
equipmentSimSchema.index({ status: 1, isExpired: 1 });
equipmentSimSchema.index({ createdAt: -1 });
equipmentSimSchema.index({ expiryNotificationSent: 1, subscriptionRenewalDate: 1 });

// Middleware قبل الحفظ
equipmentSimSchema.pre('save', function(next) {
  // تنظيف الحقول النصية
  if (this.equipmentName) {
    this.equipmentName = this.equipmentName.trim();
    // إزالة الأرقام التسلسلية من اسم المعدة إذا وجدت (مثل "1	CP 36 حربي")
    this.equipmentName = this.equipmentName.replace(/^\d+\s+/, '');
    // إزالة علامات التبويب والمسافات الزائدة
    this.equipmentName = this.equipmentName.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim();
  }
  
  if (this.location && this.location !== '—' && this.location !== '-') {
    this.location = this.location.trim();
  } else {
    this.location = '';
  }
  
  if (this.deviceType && this.deviceType !== '—' && this.deviceType !== '-') {
    this.deviceType = this.deviceType.trim();
  } else {
    this.deviceType = '';
  }
  
  if (this.simType && this.simType !== '—' && this.simType !== '-') {
    this.simType = this.simType.trim();
    // توحيد أسماء أنواع الشرائح
    const simTypeMap = {
      'orange': 'Orange',
      'vodafone': 'Vodafone',
      'etisalat': 'Etisalat',
      'we': 'We',
      '4g': '4G',
      '5g': '5G',
      'iot': 'IoT'
    };
    const lowerType = this.simType.toLowerCase();
    if (simTypeMap[lowerType]) {
      this.simType = simTypeMap[lowerType];
    }
  } else {
    this.simType = '';
  }
  
  if (this.notes && (this.notes === '—' || this.notes === '-')) {
    this.notes = '';
  }
  
  // تحديث حالة الانتهاء تلقائياً
  if (this.subscriptionRenewalDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    this.isExpired = this.subscriptionRenewalDate < today;
  } else {
    this.isExpired = false;
  }
  
  // تحقق من تواريخ صالحة
  if (this.subscriptionRenewalDate && this.subscriptionRenewalDate < new Date('2000-01-01')) {
    this.subscriptionRenewalDate = null;
  }
  
  if (this.packageRenewalDate && this.packageRenewalDate < new Date('2000-01-01')) {
    this.packageRenewalDate = null;
  }
  
  next();
});

// Middleware قبل التحديث
equipmentSimSchema.pre('findOneAndUpdate', function(next) {
  this.set({ updatedAt: new Date() });
  next();
});

// دوال مساعدة افتراضية
equipmentSimSchema.virtual('daysUntilExpiry').get(function() {
  if (!this.subscriptionRenewalDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffTime = this.subscriptionRenewalDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

equipmentSimSchema.virtual('expiryStatus').get(function() {
  if (!this.subscriptionRenewalDate) return 'unknown';
  const days = this.daysUntilExpiry;
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical';
  if (days <= 30) return 'warning';
  return 'good';
});

equipmentSimSchema.virtual('expiryStatusText').get(function() {
  const status = this.expiryStatus;
  const statusMap = {
    'expired': 'منتهي',
    'critical': 'حرج - أقل من 7 أيام',
    'warning': 'تنبيه - أقل من 30 يوم',
    'good': 'ساري',
    'unknown': 'غير محدد'
  };
  return statusMap[status] || 'غير محدد';
});

equipmentSimSchema.virtual('expiryStatusColor').get(function() {
  const status = this.expiryStatus;
  const colorMap = {
    'expired': '#ef4444',
    'critical': '#f97316',
    'warning': '#eab308',
    'good': '#10b981',
    'unknown': '#6b7280'
  };
  return colorMap[status] || '#6b7280';
});

equipmentSimSchema.virtual('formattedPackageDate').get(function() {
  if (!this.packageRenewalDate) return '—';
  return this.packageRenewalDate.toLocaleDateString('ar-EG');
});

equipmentSimSchema.virtual('formattedSubscriptionDate').get(function() {
  if (!this.subscriptionRenewalDate) return '—';
  return this.subscriptionRenewalDate.toLocaleDateString('ar-EG');
});

equipmentSimSchema.virtual('displaySimNumber').get(function() {
  if (!this.simNumber) return '—';
  // إخفاء آخر 4 أرقام للأمان (اختياري)
  // return this.simNumber.replace(/(\d{6})\d{4}/, '$1****');
  return this.simNumber;
});

// دوال ثابتة للبحث المتقدم
equipmentSimSchema.statics.findExpiringSoon = function(days = 30) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const future = new Date();
  future.setDate(today.getDate() + days);
  future.setHours(23, 59, 59, 999);
  
  return this.find({
    subscriptionRenewalDate: { $gte: today, $lte: future },
    status: 'active'
  }).sort({ subscriptionRenewalDate: 1 });
};

equipmentSimSchema.statics.findExpired = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.find({
    subscriptionRenewalDate: { $lt: today },
    status: 'active'
  }).sort({ subscriptionRenewalDate: 1 });
};

equipmentSimSchema.statics.findByLocation = function(location) {
  return this.find({ location: new RegExp(location, 'i') }).sort({ equipmentName: 1 });
};

equipmentSimSchema.statics.search = function(keyword) {
  const regex = new RegExp(keyword, 'i');
  return this.find({
    $or: [
      { equipmentName: regex },
      { location: regex },
      { deviceType: regex },
      { simNumber: regex },
      { deviceSerial: regex },
      { notes: regex }
    ]
  }).sort({ equipmentName: 1 });
};

equipmentSimSchema.statics.getStatistics = async function() {
  const total = await this.countDocuments();
  const active = await this.countDocuments({ status: 'active' });
  const inactive = await this.countDocuments({ status: 'inactive' });
  const maintenance = await this.countDocuments({ status: 'maintenance' });
  const expired = await this.countDocuments({ isExpired: true });
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiringSoon = await this.countDocuments({
    subscriptionRenewalDate: { 
      $gte: today, 
      $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) 
    },
    status: 'active'
  });
  
  const critical = await this.countDocuments({
    subscriptionRenewalDate: { 
      $gte: today, 
      $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) 
    },
    status: 'active'
  });
  
  const locations = await this.distinct('location');
  const deviceTypes = await this.distinct('deviceType');
  const simTypes = await this.distinct('simType');
  
  const withSimNumber = await this.countDocuments({ simNumber: { $ne: '', $exists: true } });
  const withSimSerial = await this.countDocuments({ simSerial: { $ne: '', $exists: true } });
  
  return {
    total,
    active,
    inactive,
    maintenance,
    expired,
    expiringSoon,
    critical,
    uniqueLocations: locations.filter(l => l && l !== '').length,
    uniqueDeviceTypes: deviceTypes.filter(d => d && d !== '').length,
    uniqueSimTypes: simTypes.filter(s => s && s !== '').length,
    withSimNumber,
    withSimSerial
  };
};

// دوال للبحث عن التكرارات
equipmentSimSchema.statics.findDuplicateSimNumbers = async function() {
  return this.aggregate([
    { $match: { simNumber: { $ne: '', $exists: true } } },
    { $group: { _id: '$simNumber', count: { $sum: 1 }, ids: { $push: '$_id' } } },
    { $match: { count: { $gt: 1 } } }
  ]);
};

equipmentSimSchema.statics.findDuplicateSimSerials = async function() {
  return this.aggregate([
    { $match: { simSerial: { $ne: '', $exists: true } } },
    { $group: { _id: '$simSerial', count: { $sum: 1 }, ids: { $push: '$_id' } } },
    { $match: { count: { $gt: 1 } } }
  ]);
};

// منع OverwriteModelError
const modelName = 'EquipmentSim';
module.exports = mongoose.models[modelName] 
  ? mongoose.models[modelName] 
  : mongoose.model(modelName, equipmentSimSchema);