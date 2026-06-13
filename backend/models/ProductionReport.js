// backend/models/ProductionReport.js
const mongoose = require('mongoose');

const productionReportSchema = new mongoose.Schema({
  // المحطة
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: [true, 'المحطة مطلوبة']
  },

  stationName: {
    type: String,
    trim: true
  },

  // التاريخ
  reportDate: {
    type: Date,
    required: [true, 'تاريخ التقرير مطلوب']
  },

  // رقم فاتورة الإنتاج
  invoiceNumber: {
    type: String,
    trim: true,
    default: ''
  },

  // الجهد (مثال: 250 / 350)
  voltage: {
    type: String,
    trim: true,
    default: ''
  },

  // المضخة (مثال: CP 100)
  pump: {
    type: String,
    trim: true,
    default: ''
  },

  // ملاحظات الحسابات
  accountingNotes: {
    type: String,
    trim: true,
    default: ''
  },

  // من قام بإنشاء/تعديل التقرير
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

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

// دالة الوقت المصري
productionReportSchema.pre('save', function(next) {
  const now = new Date();
  const egyptTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));

  if (!this.createdAt) {
    this.createdAt = egyptTime;
    this.updatedAt = egyptTime;
  } else {
    this.updatedAt = egyptTime;
  }

  if (this.reportDate && typeof this.reportDate === 'string') {
    this.reportDate = new Date(this.reportDate);
  }

  next();
});

// إضافة فهارس
productionReportSchema.index({ stationId: 1, reportDate: 1 }, { unique: true });
productionReportSchema.index({ reportDate: 1 });

module.exports = mongoose.model('ProductionReport', productionReportSchema);
