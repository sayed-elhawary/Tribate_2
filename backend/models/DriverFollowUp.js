const mongoose = require('mongoose');

const driverFollowUpSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'الكود مطلوب'],
    trim: true,
    unique: true
  },
  carType: {
    type: String,
    required: [true, 'نوع السيارة مطلوب'],
    trim: true
  },
  management: {
    type: String,
    default: '',
    trim: true
  },
  // اسم المندوب
  delegateName: {
    type: String,
    default: '',
    trim: true
  },
  // اتجاهات المندوب (الحقل الجديد)
  delegateDirections: {
    type: String,
    default: '',
    trim: true
  },
  plateNumber: {
    type: String,
    required: [true, 'رقم اللوحة مطلوب'],
    trim: true
  },
  driverName: {
    type: String,
    default: '',
    trim: true
  },
  phoneNumber: {
    type: String,
    default: '',
    trim: true
  },
  notes: {
    type: String,
    default: ''
  },
  carCategory: {
    type: String,
    enum: ['ملاكي', 'نقل', 'أجرة', 'ميني باص', 'أخرى'],
    default: 'ملاكي'
  },
  status: {
    type: String,
    enum: ['نشطة', 'تحت الصيانة', 'موقوفة', 'مباعة', 'بدون سائق'],
    default: 'نشطة'
  }
}, {
  timestamps: true,
  strict: false   // مهم جداً للسماح بإضافة حقول جديدة في المستقبل
});

// Middleware لتحويل الكود إلى Uppercase قبل الحفظ
driverFollowUpSchema.pre('save', function (next) {
  if (this.code) {
    this.code = this.code.toUpperCase().trim();
  }
  next();
});

// Middleware للتحديث (findOneAndUpdate)
driverFollowUpSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();

  // تحويل الكود إلى Uppercase
  if (update.code) {
    update.code = update.code.toUpperCase().trim();
  }

  // تنظيف الحقول النصية
  const textFields = ['delegateName', 'delegateDirections', 'management', 'driverName', 'phoneNumber', 'notes'];
  
  textFields.forEach(field => {
    if (update[field] !== undefined) {
      update[field] = String(update[field] || '').trim();
    }
  });

  next();
});

module.exports = mongoose.model('DriverFollowUp', driverFollowUpSchema);