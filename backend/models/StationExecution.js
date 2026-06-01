const mongoose = require('mongoose');

const stationExecutionSchema = new mongoose.Schema({
  employeeCode: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  employeeName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index للبحث السريع
stationExecutionSchema.index({ employeeName: 'text', employeeCode: 'text', location: 'text' });

module.exports = mongoose.model('StationExecution', stationExecutionSchema);