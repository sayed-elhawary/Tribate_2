// models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'يرجى إدخال بريد إلكتروني صحيح'
    ]
  },

  password: {
    type: String,
    required: [true, 'كلمة المرور مطلوبة'],
    minlength: [6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل']
  },

// models/User.js - الجزء المعدل من role enum
  role: {
    type: String,
    enum: {
      values: ['admin', 'gps', 'station_manager', 'employee', 'user'],
      message: 'الدور يجب أن يكون واحد من: admin, gps, station_manager, employee, user'
    },
    default: 'employee'
  },
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true,
    maxlength: [100, 'الاسم لا يمكن أن يتجاوز 100 حرف']
  },

  code: {
    type: String,
    trim: true,
    unique: false,
    sparse: true
  },

  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: function() {
      return this.role === 'employee';
    }
  },

  isActive: {
    type: Boolean,
    default: true
  },

  lastLogin: {
    type: Date,
    default: null
  }

}, { 
  timestamps: { 
    createdAt: 'createdAt', 
    updatedAt: 'updatedAt' 
  } 
});

userSchema.pre('save', function(next) {
  if (!this.createdAt) {
    const now = new Date();
    this.createdAt = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  }
  this.updatedAt = new Date(new Date().getTime() + (2 * 60 * 60 * 1000));
  next();
});

userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

userSchema.virtual('stationName').get(function() {
  return this.stationId?.name || 'غير محدد';
});

userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ stationId: 1 });
userSchema.index({ code: 1 });

userSchema.methods.canManageAll = function() {
  return this.role === 'admin' || this.role === 'gps';
};

userSchema.methods.isEmployee = function() {
  return this.role === 'employee';
};

module.exports = mongoose.model('User', userSchema);
