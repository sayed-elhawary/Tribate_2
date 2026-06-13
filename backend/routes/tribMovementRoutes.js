// backend/routes/tribMovementRoutes.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// Import Models
const Station = require('../models/Station');
const Mixer = require('../models/Mixer');
const TribEmployee = require('../models/TribEmployee');
const Trip = require('../models/Trip');
const User = require('../models/User');
const Notification = require('../models/Notification');
const PourLocation = require('../models/PourLocation');
const imageHelper = require('../utils/imageHelper');

// ==================== HELPER FUNCTIONS ====================

const getEgyptTime = () => {
  return new Date(); // نخزن الوقت بدون إضافة، ونعتمد على timeZone في العرض
};
const formatEgyptTime = (date) => {
  if (!date) return 'غير محدد';
  return new Date(date).toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
};

const setEgyptTimeForSave = (doc) => {
  const egyptTime = getEgyptTime();
  doc.createdAt = egyptTime;
  doc.updatedAt = egyptTime;
  return doc;
};

const getRoleLabel = (role) => {
  if (role === 'admin') return 'مدير';
  if (role === 'gps') return 'مشرف GPS';
  return role || '';
};

const createNotification = async (trip, type, reviewer = null, notes = '') => {
  try {
    let title = '';
    let message = '';
    let recipients = [];

    if (type === 'new_trip') {
      title = '📦 تربة جديدة مسجلة';
      message = `تم تسجيل تربة جديدة من ${trip.stationName || 'محطة غير محددة'} بكمية ${trip.loadMeters} م³ إلى موقع ${trip.pourLocation} - رقم البون: ${trip.voucherNumber || 'غير محدد'}`;
      const gpsAdmins = await User.find({ role: { $in: ['gps', 'admin'] }, isActive: true }).select('_id');
      recipients = gpsAdmins.map(u => u._id);
    } else if (type === 'trip_reviewed') {
      title = '✅ تمت مراجعة التربة';
      message = `تمت مراجعة التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'} - رقم البون: ${trip.voucherNumber || 'غير محدد'}${notes ? ` مع ملاحظات: ${notes}` : ''}`;
      if (trip.createdBy) {
        recipients = [trip.createdBy];
      }
    } else if (type === 'trip_deleted') {
      title = '🗑️ تم حذف تربة';
      message = `تم حذف التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'} - رقم البون: ${trip.voucherNumber || 'غير محدد'}`;
      if (trip.createdBy) {
        recipients = [trip.createdBy];
      }
    } else if (type === 'trip_cancelled') {
      title = '❌ تم إلغاء تربة';
      message = `تم إلغاء التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'} - رقم البون: ${trip.voucherNumber || 'غير محدد'}${notes ? ` سبب: ${notes}` : ''}`;
      if (trip.createdBy) {
        recipients = [trip.createdBy];
      }
    } else if (type === 'trip_restored') {
      title = '↩️ تم استعادة تربة';
      message = `تم استعادة التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'} - رقم البون: ${trip.voucherNumber || 'غير محدد'}`;
      if (trip.createdBy) {
        recipients = [trip.createdBy];
      }
    }

    if (recipients.length === 0) return;

    const notification = new Notification({
      title,
      message,
      type,
      tripId: trip._id,
      recipients,
      createdBy: reviewer?._id || trip.createdBy,
      tripNumber: trip.tripNumber || trip._id.toString().slice(-6),
      stationName: trip.stationName,
      loadMeters: trip.loadMeters,
      pourLocation: trip.pourLocation,
      notes: notes || trip.notes,
      reviewedBy: reviewer ? { _id: reviewer._id, name: reviewer.name } : null
    });

    await notification.save();
    console.log(`✅ Notification created: ${type}`);
  } catch (err) {
    console.error('Error creating notification:', err);
  }
};

// ==================== STATIONS ROUTES ====================

router.get('/stations', async (req, res) => {
  try {
    console.log('📡 GET /stations - User:', req.user?.email, 'Role:', req.user?.role);

    let stations;
    if (req.user && req.user.role === 'employee' && req.user.stationId) {
      const station = await Station.findById(req.user.stationId);
      stations = station ? [station] : [];
    } else {
      stations = await Station.find().sort({ createdAt: -1 });
    }

    const formattedStations = stations.map(station => ({
      ...station.toObject(),
      createdAtFormatted: station.createdAt ? formatEgyptTime(station.createdAt) : null
    }));

    console.log(`✅ Returning ${stations.length} stations`);
    res.json(formattedStations);
  } catch (err) {
    console.error('Error in GET /stations:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/stations', async (req, res) => {
  try {
    const { name, code, address, phone, notes } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'اسم المحطة مطلوب' });
    }

    const existingStation = await Station.findOne({ name: name.trim() });
    if (existingStation) {
      return res.status(409).json({ success: false, message: 'اسم المحطة موجود مسبقاً' });
    }

    const station = new Station({
      name: name.trim(),
      code: code?.trim(),
      address: address?.trim(),
      phone: phone?.trim(),
      notes: notes?.trim(),
      createdBy: req.user?._id
    });

    setEgyptTimeForSave(station);
    const saved = await station.save();
    res.status(201).json({ success: true, data: saved, message: 'تم إضافة المحطة بنجاح' });
  } catch (err) {
    console.error('Error in POST /stations:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/stations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, address, phone, notes, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف المحطة غير صالح' });
    }

    const station = await Station.findById(id);
    if (!station) {
      return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
    }

    if (name && name.trim() !== station.name) {
      const existing = await Station.findOne({ name: name.trim() });
      if (existing && existing._id.toString() !== id) {
        return res.status(409).json({ success: false, message: 'اسم المحطة موجود مسبقاً' });
      }
      station.name = name.trim();
    }

    if (code !== undefined) station.code = code?.trim();
    if (address !== undefined) station.address = address?.trim();
    if (phone !== undefined) station.phone = phone?.trim();
    if (notes !== undefined) station.notes = notes?.trim();
    if (isActive !== undefined) station.isActive = isActive;

    station.updatedAt = getEgyptTime();
    await station.save();
    res.json({ success: true, data: station, message: 'تم تحديث المحطة بنجاح' });
  } catch (err) {
    console.error('Error in PUT /stations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/stations/:id', async (req, res) => {
  try {
    const stationId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({ success: false, message: 'معرف المحطة غير صالح' });
    }

    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
    }

    await Mixer.deleteMany({ stationId });
    await TribEmployee.deleteMany({ stationId });
    await Trip.deleteMany({ stationId });
    await User.updateMany({ stationId }, { $set: { stationId: null } });
    await Station.findByIdAndDelete(stationId);

    res.json({ success: true, message: 'تم حذف المحطة وجميع البيانات المرتبطة بها بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /stations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== MIXERS ROUTES ====================

router.get('/mixers', async (req, res) => {
  try {
    let query = {};
    if (req.user && (req.user.role === 'employee' || req.user.role === 'station_manager') && req.user.stationId) {
      query.stationId = req.user.stationId;
    }
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const mixers = await Mixer.find(query).populate('stationId', 'name').sort({ createdAt: -1 });
    const formattedMixers = mixers.map(mixer => ({
      _id: mixer._id,
      code: mixer.code,
      name: mixer.name,
      stationId: mixer.stationId?._id || mixer.stationId,
      stationName: mixer.stationId?.name || 'غير محدد',
      type: mixer.type,
      capacity: mixer.capacity,
      isActive: mixer.isActive !== false,
      createdAt: mixer.createdAt,
      createdAtFormatted: mixer.createdAt ? formatEgyptTime(mixer.createdAt) : null
    }));

    res.json({ success: true, data: formattedMixers });
  } catch (err) {
    console.error('Error in GET /mixers:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/mixers', async (req, res) => {
  try {
    const { code, name, stationId, type, capacity } = req.body;

    if (!code || code.trim() === '') {
      return res.status(400).json({ success: false, message: 'كود الخلاطة مطلوب' });
    }

    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
    }

    const existingMixer = await Mixer.findOne({ code: code.trim().toUpperCase() });
    if (existingMixer) {
      return res.status(409).json({ success: false, message: 'كود الخلاطة موجود مسبقاً' });
    }

    const mixer = new Mixer({
      code: code.trim().toUpperCase(),
      name: name?.trim(),
      stationId,
      stationName: station.name,
      type: type || 'mobile',
      capacity: capacity ? parseFloat(capacity) : 0,
      createdBy: req.user?._id
    });

    setEgyptTimeForSave(mixer);
    const saved = await mixer.save();
    res.status(201).json({ success: true, data: saved, message: 'تم تكويد الخلاطة بنجاح' });
  } catch (err) {
    console.error('Error in POST /mixers:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/mixers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, stationId, type, capacity, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الخلاطة غير صالح' });
    }

    const mixer = await Mixer.findById(id);
    if (!mixer) {
      return res.status(404).json({ success: false, message: 'الخلاطة غير موجودة' });
    }

    if (code && code.trim().toUpperCase() !== mixer.code) {
      const existing = await Mixer.findOne({ code: code.trim().toUpperCase() });
      if (existing && existing._id.toString() !== id) {
        return res.status(409).json({ success: false, message: 'كود الخلاطة موجود مسبقاً' });
      }
      mixer.code = code.trim().toUpperCase();
    }

    if (name !== undefined) mixer.name = name?.trim();
    if (type !== undefined) mixer.type = type;
    if (capacity !== undefined) mixer.capacity = capacity ? parseFloat(capacity) : 0;
    if (isActive !== undefined) mixer.isActive = isActive;

    if (stationId && stationId !== String(mixer.stationId)) {
      const station = await Station.findById(stationId);
      if (!station) {
        return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
      }
      mixer.stationId = stationId;
      mixer.stationName = station.name;
    }

    mixer.updatedAt = getEgyptTime();
    await mixer.save();

    res.json({ success: true, data: mixer, message: 'تم تعديل الخلاطة بنجاح' });
  } catch (err) {
    console.error('Error in PUT /mixers/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/mixers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الخلاطة غير صالح' });
    }

    const result = await Mixer.collection.deleteOne({ _id: new mongoose.Types.ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'الخلاطة غير موجودة' });
    }

    res.json({ success: true, message: 'تم حذف الخلاطة بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /mixers/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== EMPLOYEES ROUTES ====================

router.get('/employees', async (req, res) => {
  try {
    let query = {};
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const employees = await User.find(query)
      .populate('stationId', 'name')
      .select('-password')
      .sort({ createdAt: -1 });

    const formattedEmployees = employees.map(emp => ({
      _id: emp._id,
      email: emp.email,
      name: emp.name,
      code: emp.code || emp.email,
      stationId: emp.stationId?._id || emp.stationId,
      stationName: emp.stationId?.name || 'غير محدد',
      role: emp.role,
      isActive: emp.isActive !== false,
      createdAt: emp.createdAt
    }));

    res.json({ success: true, data: formattedEmployees });
  } catch (err) {
    console.error('Error in GET /employees:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/employees', async (req, res) => {
  try {
    const { email, name, password, stationId, role, code } = req.body;

    if (!email) return res.status(400).json({ success: false, message: 'البريد الإلكتروني مطلوب' });
    if (!name) return res.status(400).json({ success: false, message: 'الاسم مطلوب' });
    if (!password) return res.status(400).json({ success: false, message: 'كلمة المرور مطلوبة' });

    const station = await Station.findById(stationId);
    if (!station) return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(409).json({ success: false, message: 'البريد الإلكتروني مستخدم بالفعل' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      email: email.toLowerCase().trim(),
      name: name.trim(),
      password: hashedPassword,
      role: role || 'employee',
      stationId,
      code: code || email.split('@')[0]
    });

    setEgyptTimeForSave(newUser);
    const saved = await newUser.save();
    const userWithoutPassword = saved.toObject();
    delete userWithoutPassword.password;

    res.status(201).json({ success: true, data: userWithoutPassword, message: 'تم تكويد الموظف بنجاح' });
  } catch (err) {
    console.error('Error in POST /employees:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/employees/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, stationId, password } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الموظف غير صالح' });
    }

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'الموظف غير موجود' });
    }

    if (employee.role === 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن تعديل حساب المدير الرئيسي' });
    }

    if (name) employee.name = name.trim();
    if (stationId) employee.stationId = stationId;
    if (password && password.trim()) {
      employee.password = await bcrypt.hash(password.trim(), 10);
    }

    employee.updatedAt = getEgyptTime();
    await employee.save();

    const result = employee.toObject();
    delete result.password;

    res.json({ success: true, data: result, message: 'تم تعديل الموظف بنجاح' });
  } catch (err) {
    console.error('Error in PUT /employees/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/employees/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الموظف غير صالح' });
    }

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'الموظف غير موجود' });
    }

    if (employee.role === 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن حذف حساب المدير الرئيسي' });
    }

    await User.findByIdAndDelete(id);
    res.json({ success: true, message: 'تم حذف الموظف بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /employees/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== TRIPS ROUTES ====================

router.get('/trips/pending', async (req, res) => {
  try {
    if (!req.user || (req.user.role !== 'gps' && req.user.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    let query = { status: 'pending' };
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const pendingTrips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('createdBy', 'name email')
      .populate('pourLocationId', 'name address')
      .sort({ createdAt: -1 });

    const formattedTrips = pendingTrips.map(trip => ({
      _id: trip._id,
      tripNumber: trip.tripNumber,
      stationId: trip.stationId?._id || trip.stationId,
      stationName: trip.stationId?.name || 'غير محدد',
      truckCode: trip.truckCode,
      mixerName: trip.mixerName,
      employeeCode: trip.employeeCode,
      employeeName: trip.employeeName,
      driverCode: trip.driverCode || '',
      driverName: trip.driverName || '',
      loadMeters: trip.loadMeters,
      voucherNumber: trip.voucherNumber || '',
      pourLocation: trip.pourLocation,
      notes: trip.notes,
      imageData: trip.imageData,
      createdByName: trip.createdBy?.name,
      createdAt: trip.createdAt,
      createdAtFormatted: trip.createdAt ? formatEgyptTime(trip.createdAt) : null
    }));

    res.json({ success: true, data: formattedTrips, count: formattedTrips.length });
  } catch (err) {
    console.error('Error in GET /trips/pending:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/trips/statistics', async (req, res) => {
  try {
    let query = {};

    if (req.user && (req.user.role === 'employee' || req.user.role === 'station_manager') && req.user.stationId) {
      query.stationId = req.user.stationId;
    }

    if (req.query.startDate) {
      query.createdAt = { $gte: new Date(req.query.startDate) };
    }
    if (req.query.endDate) {
      query.createdAt = { ...query.createdAt, $lte: new Date(req.query.endDate) };
    }

    const totalTrips = await Trip.countDocuments(query);
    const pendingTrips = await Trip.countDocuments({ ...query, status: 'pending' });
    const reviewedTrips = await Trip.countDocuments({ ...query, status: 'reviewed' });

    const totalLoadMeters = await Trip.aggregate([
      { $match: query },
      { $group: { _id: null, total: { $sum: '$loadMeters' } } }
    ]);

    const tripsByStation = await Trip.aggregate([
      { $match: query },
      { $group: { _id: '$stationName', count: { $sum: 1 }, totalLoad: { $sum: '$loadMeters' } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalTrips,
        pendingTrips,
        reviewedTrips,
        totalLoadMeters: totalLoadMeters[0]?.total || 0,
        tripsByStation
      }
    });
  } catch (err) {
    console.error('Error in GET /trips/statistics:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /trips - مع دعم فلتر موقع الصبة والتربات الملغية
// backend/routes/tribMovementRoutes.js
// استبدل دالة GET /trips بالكامل بهذه الدالة

router.get('/trips', async (req, res) => {
  try {
    let query = {};

    // الموظف العادي ومدير المحطة يرون فقط تربات محطتهم
    if (req.user && (req.user.role === 'employee' || req.user.role === 'station_manager') && req.user.stationId) {
      query.stationId = req.user.stationId;
    }
    
    // فلتر المحطة
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }
    
    // فلتر الحالة
    if (req.query.status && ['pending', 'reviewed'].includes(req.query.status)) {
      query.status = req.query.status;
    }
    
    // ✅ فلتر تاريخ البداية (الأهم)
    if (req.query.startDate) {
      const startDate = new Date(req.query.startDate);
      query.createdAt = { $gte: startDate };
    }
    
    // ✅ فلتر تاريخ النهاية (الأهم)
    if (req.query.endDate) {
      const endDate = new Date(req.query.endDate);
      query.createdAt = { ...query.createdAt, $lte: endDate };
    }
    
    // فلتر بموقع الصبة
    if (req.query.pourLocationId && mongoose.Types.ObjectId.isValid(req.query.pourLocationId)) {
      query.pourLocationId = req.query.pourLocationId;
    }
    
    // فلتر برقم البون (بحث جزئي)
    if (req.query.voucherNumber && req.query.voucherNumber.trim()) {
      query.voucherNumber = { $regex: req.query.voucherNumber.trim(), $options: 'i' };
    }
    
    // ✅ فلتر بكود السائق (بحث جزئي) - محسّن
    if (req.query.driverCode && req.query.driverCode.trim()) {
      const searchTerm = req.query.driverCode.trim();
      query.$or = [
        { driverCode: { $regex: searchTerm, $options: 'i' } },
        { driverName: { $regex: searchTerm, $options: 'i' } }
      ];
    }
    
    // فلتر بكود العربية (بحث جزئي)
    if (req.query.mixerCode && req.query.mixerCode.trim()) {
      const searchTerm = req.query.mixerCode.trim();
      if (!query.$or) query.$or = [];
      query.$or.push(
        { truckCode: { $regex: searchTerm, $options: 'i' } }
      );
      const mixerIds = await Mixer.find({ code: { $regex: searchTerm, $options: 'i' } }).distinct('_id');
      if (mixerIds.length) {
        query.$or.push({ mixerId: { $in: mixerIds } });
      }
    }

    // فلتر بالتربات الملغية
    if (req.query.showCancelled === 'true') {
      // لا نضيف فلتر isCancelled - نظهر الكل
    } else if (req.query.showCancelled === 'only') {
      query.isCancelled = true;
    } else {
      query.isCancelled = false; // الوضع الافتراضي: لا نظهر الملغيات
    }

    console.log('📡 Executing query with filters:', JSON.stringify(query, null, 2));

    // ✅ إزالة .limit(100) لجلب كل البيانات في الفترة الزمنية
    const trips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('createdBy', 'name email')
      .populate('pourLocationId', 'name address')
      .sort({ createdAt: -1 });
      // .limit(100); <-- تم إزالة هذا السطر بالكامل

    console.log(`✅ Found ${trips.length} trips matching the query`);

    const formattedTrips = trips.map(trip => ({
      _id: trip._id,
      tripNumber: trip.tripNumber,
      stationId: trip.stationId?._id || trip.stationId,
      stationName: trip.stationId?.name || 'غير محدد',
      truckCode: trip.truckCode,
      mixerId: trip.mixerId,
      mixerName: trip.mixerName || '',
      employeeCode: trip.employeeCode,
      employeeName: trip.employeeName,
      driverCode: trip.driverCode || '',
      driverName: trip.driverName || '',
      loadMeters: trip.loadMeters,
      voucherNumber: trip.voucherNumber || '',
      pourLocationId: trip.pourLocationId,
      pourLocation: trip.pourLocation,
      pourLocationDetail: trip.pourLocationDetail || '',
      notes: trip.notes,
      status: trip.status || 'pending',
      isCancelled: trip.isCancelled || false,
      cancelledBy: trip.cancelledBy,
      cancelledAt: trip.cancelledAt,
      cancelReason: trip.cancelReason || '',
      imageUrl: trip.imagePath || trip.imageUrl || trip.imageData,
      imagePath: trip.imagePath,
      imageData: trip.imageData,
      reviewedBy: trip.reviewedBy,
      reviewedByName: trip.reviewedByName || trip.reviewedBy?.name || '',
      reviewedByRole: trip.reviewedByRole || trip.reviewedBy?.role || '',
      reviewedByRoleLabel: getRoleLabel(trip.reviewedByRole || trip.reviewedBy?.role || ''),
      reviewedAt: trip.reviewedAt,
      reviewNotes: trip.reviewNotes,
      createdBy: trip.createdBy,
      createdByName: trip.createdBy?.name,
      createdAt: trip.createdAt,
      createdAtFormatted: trip.createdAt ? formatEgyptTime(trip.createdAt) : null,
      updatedAt: trip.updatedAt,
      updatedAtFormatted: trip.updatedAt ? formatEgyptTime(trip.updatedAt) : null
    }));
    
    res.json({ success: true, data: formattedTrips, count: formattedTrips.length });
  } catch (err) {
    console.error('Error in GET /trips:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});
router.get('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('createdBy', 'name email')
      .populate('pourLocationId', 'name address');

    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    const formattedTrip = {
      _id: trip._id,
      tripNumber: trip.tripNumber,
      stationId: trip.stationId?._id || trip.stationId,
      stationName: trip.stationId?.name || 'غير محدد',
      truckCode: trip.truckCode,
      mixerId: trip.mixerId,
      mixerName: trip.mixerName || '',
      employeeCode: trip.employeeCode,
      employeeName: trip.employeeName,
      driverCode: trip.driverCode || '',
      driverName: trip.driverName || '',
      loadMeters: trip.loadMeters,
      voucherNumber: trip.voucherNumber || '',
      pourLocationId: trip.pourLocationId,
      pourLocation: trip.pourLocation,
      pourLocationDetail: trip.pourLocationDetail || '',
      notes: trip.notes,
      status: trip.status || 'pending',
      isCancelled: trip.isCancelled || false,
      imageUrl: trip.imageUrl,
      imageData: trip.imageData,
      reviewedBy: trip.reviewedBy,
      reviewedByName: trip.reviewedByName || trip.reviewedBy?.name || '',
      reviewedByRole: trip.reviewedByRole || trip.reviewedBy?.role || '',
      reviewedByRoleLabel: getRoleLabel(trip.reviewedByRole || trip.reviewedBy?.role || ''),
      reviewedAt: trip.reviewedAt,
      reviewNotes: trip.reviewNotes,
      createdBy: trip.createdBy,
      createdByName: trip.createdBy?.name,
      createdAt: trip.createdAt,
      createdAtFormatted: trip.createdAt ? formatEgyptTime(trip.createdAt) : null
    };

    res.json({ success: true, data: formattedTrip });
  } catch (err) {
    console.error('Error in GET /trips/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /trips - تسجيل تربة جديدة
// POST /trips - تسجيل تربة جديدة مع إنشاء خلاطة تلقائياً إذا لم تكن موجودة
// POST /trips - تسجيل تربة جديدة مع حفظ الصورة في ملف
router.post('/trips', async (req, res) => {
  try {
    let {
      stationId,
      mixerId,
      truckCode,
      employeeCode,
      driverCode,
      driverName,
      loadMeters,
      pourLocationId,
      pourLocation,
      pourLocationDetail,
      voucherNumber,
      notes,
      imageData
    } = req.body;

    console.log('📝 Registering trip - Station:', stationId, 'Mixer:', mixerId);
    console.log('📍 Pour location ID:', pourLocationId);
    console.log('📄 Voucher number:', voucherNumber);
    console.log('🖼️ Has image:', !!imageData);

    if (req.user && req.user.role === 'employee') {
      stationId = req.user.stationId;
      employeeCode = req.user.email;
      if (!stationId) {
        return res.status(400).json({ success: false, message: 'لا توجد محطة مرتبطة بحسابك' });
      }
    }

    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
    }

    let finalTruckCode = truckCode;
    let mixerName = '';
    let finalMixerId = mixerId;

    // معالجة الخلاطة: البحث أو الإنشاء التلقائي
    if (finalMixerId) {
      const mixer = await Mixer.findById(finalMixerId);
      if (mixer) {
        finalTruckCode = mixer.code;
        mixerName = mixer.name || '';
        console.log(`✅ Mixer found by ID: ${finalTruckCode} (${mixerName})`);
      } else {
        finalTruckCode = truckCode;
        mixerName = truckCode || '';
        finalMixerId = null;
        console.log(`⚠️ Mixer not found by ID, using truckCode: ${finalTruckCode}`);
      }
    } else if (finalTruckCode && finalTruckCode.trim()) {
      const existingMixer = await Mixer.findOne({
        code: finalTruckCode.trim().toUpperCase()
      });

      if (existingMixer) {
        finalMixerId = existingMixer._id;
        mixerName = existingMixer.name || '';
        console.log(`✅ Found existing mixer by code: ${finalTruckCode} (${mixerName})`);
      } else {
        console.log(`🆕 Creating new mixer automatically: ${finalTruckCode}`);

        const newMixer = new Mixer({
          code: finalTruckCode.trim().toUpperCase(),
          name: finalTruckCode.trim().toUpperCase(),
          stationId: stationId,
          stationName: station.name,
          type: 'mobile',
          capacity: 0,
          isActive: true,
          createdBy: req.user?._id
        });

        const savedMixer = await newMixer.save();
        finalMixerId = savedMixer._id;
        mixerName = savedMixer.name || '';
        console.log(`✅ New mixer created: ${finalTruckCode} (ID: ${finalMixerId})`);
      }
    }

    if (!finalTruckCode) {
      return res.status(400).json({ success: false, message: 'كود العربية مطلوب' });
    }
    if (!loadMeters || loadMeters <= 0) {
      return res.status(400).json({ success: false, message: 'كمية الحمولة يجب أن تكون أكبر من 0' });
    }
    if (!voucherNumber || voucherNumber.trim() === '') {
      return res.status(400).json({ success: false, message: 'رقم البون مطلوب' });
    }

    // التحقق من عدم تكرار رقم البون في نفس المحطة
    const existingTripWithSameVoucherInStation = await Trip.findOne({
      stationId: stationId,
      voucherNumber: voucherNumber.trim().toUpperCase()
    });

    if (existingTripWithSameVoucherInStation) {
      return res.status(409).json({
        success: false,
        message: `⚠️ رقم البون "${voucherNumber}" موجود مسبقاً في محطة "${station.name}". لا يمكن إدخال نفس رقم البون مرتين في نفس المحطة.`
      });
    }

    let finalPourLocation = pourLocation;
    let finalPourLocationId = pourLocationId || null;

    if (pourLocationId && mongoose.Types.ObjectId.isValid(pourLocationId)) {
      const savedLocation = await PourLocation.findById(pourLocationId);
      if (savedLocation && savedLocation.isActive) {
        finalPourLocation = savedLocation.name;
        finalPourLocationId = savedLocation._id;
      } else {
        return res.status(400).json({ success: false, message: 'موقع الصبة المحدد غير موجود أو غير نشط' });
      }
    }

    if (!finalPourLocation || finalPourLocation.trim() === '') {
      return res.status(400).json({ success: false, message: 'موقع الصبة مطلوب' });
    }

    let employeeName = '';
    const employee = await User.findOne({ $or: [{ email: employeeCode }, { code: employeeCode }] });
    if (employee) {
      employeeName = employee.name;
    }

    const egyptTime = getEgyptTime();
    const tripNumber = `TRB-${Date.now().toString().slice(-8)}`;
    const tempId = new mongoose.Types.ObjectId();
    
    // ✅ حفظ الصورة في ملف إذا وجدت وليست base64 قديمة
    let savedImagePath = null;
    if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image')) {
      try {
        savedImagePath = await imageHelper.saveImageToFile(
          imageData, 
          tempId.toString(), 
          voucherNumber.trim().toUpperCase()
        );
        console.log('✅ Image saved to file:', savedImagePath);
      } catch (err) {
        console.error('Error saving image to file:', err);
      }
    }

    const trip = new Trip({
      _id: tempId,
      tripNumber,
      stationId,
      stationName: station.name,
      mixerId: finalMixerId,
      truckCode: finalTruckCode.trim().toUpperCase(),
      mixerName: mixerName,
      employeeCode,
      employeeName,
      driverCode: driverCode?.trim() || '',
      driverName: driverName?.trim() || driverCode?.trim() || '',
      loadMeters: parseFloat(loadMeters),
      voucherNumber: voucherNumber.trim().toUpperCase(),
      pourLocationId: finalPourLocationId,
      pourLocation: finalPourLocation.trim(),
      pourLocationDetail: pourLocationDetail?.trim() || '',
      notes: notes?.trim(),
      imagePath: savedImagePath,        // المسار الجديد
      imageData: savedImagePath ? null : (imageData || null), // فقط لو فشل الحفظ
      status: 'pending',
      isCancelled: false,
      createdBy: req.user?._id,
      createdAt: egyptTime,
      updatedAt: egyptTime
    });

    const saved = await trip.save();
    await createNotification(saved, 'new_trip');

    res.status(201).json({
      success: true,
      data: {
        _id: saved._id,
        tripNumber: saved.tripNumber,
        stationId: saved.stationId,
        stationName: saved.stationName,
        truckCode: saved.truckCode,
        mixerId: saved.mixerId,
        mixerName: saved.mixerName,
        employeeCode: saved.employeeCode,
        employeeName: saved.employeeName,
        driverCode: saved.driverCode,
        driverName: saved.driverName,
        loadMeters: saved.loadMeters,
        voucherNumber: saved.voucherNumber,
        pourLocationId: saved.pourLocationId,
        pourLocation: saved.pourLocation,
        pourLocationDetail: saved.pourLocationDetail,
        imagePath: saved.imagePath,
        imageData: saved.imageData,
        imageUrl: saved.imagePath || saved.imageData,  // للتوافق مع frontend
        status: saved.status,
        createdAt: saved.createdAt,
        createdAtFormatted: formatEgyptTime(saved.createdAt)
      },
      message: 'تم تسجيل التربة بنجاح'
    });
  } catch (err) {
    console.error('Error in POST /trips:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});


router.put('/trips/:id/review', async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    if (!req.user || (req.user.role !== 'gps' && req.user.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    if (trip.status === 'reviewed') {
      return res.status(400).json({ success: false, message: 'هذه التربة تمت مراجعتها بالفعل' });
    }

    const egyptTime = getEgyptTime();
    const reviewerName = req.user.name || req.user.email || '';
    const reviewerRole = req.user.role || '';

    trip.status = 'reviewed';
    trip.reviewedBy = req.user._id;
    trip.reviewedByName = reviewerName;
    trip.reviewedByRole = reviewerRole;
    trip.reviewedAt = egyptTime;
    trip.reviewNotes = notes?.trim() || '';
    trip.updatedAt = egyptTime;

    await trip.save();
    await createNotification(trip, 'trip_reviewed', req.user, notes);

    const updatedTrip = await Trip.findById(id)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('pourLocationId', 'name address');

    res.json({
      success: true,
      data: {
        _id: updatedTrip._id,
        tripNumber: updatedTrip.tripNumber,
        stationId: updatedTrip.stationId?._id || updatedTrip.stationId,
        stationName: updatedTrip.stationId?.name || 'غير محدد',
        truckCode: updatedTrip.truckCode,
        mixerId: updatedTrip.mixerId,
        mixerName: updatedTrip.mixerName || '',
        employeeCode: updatedTrip.employeeCode,
        employeeName: updatedTrip.employeeName,
        driverCode: updatedTrip.driverCode || '',
        driverName: updatedTrip.driverName || '',
        loadMeters: updatedTrip.loadMeters,
        voucherNumber: updatedTrip.voucherNumber || '',
        pourLocation: updatedTrip.pourLocation,
        notes: updatedTrip.notes,
        status: updatedTrip.status,
        imageUrl: updatedTrip.imageUrl,
        imageData: updatedTrip.imageData,
        reviewedBy: updatedTrip.reviewedBy,
        reviewedByName: updatedTrip.reviewedByName || updatedTrip.reviewedBy?.name || reviewerName,
        reviewedByRole: updatedTrip.reviewedByRole || updatedTrip.reviewedBy?.role || reviewerRole,
        reviewedByRoleLabel: getRoleLabel(updatedTrip.reviewedByRole || reviewerRole),
        reviewedAt: updatedTrip.reviewedAt,
        reviewNotes: updatedTrip.reviewNotes,
        createdAt: updatedTrip.createdAt,
        createdAtFormatted: updatedTrip.createdAt ? formatEgyptTime(updatedTrip.createdAt) : null
      },
      message: 'تمت مراجعة التربة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /trips/:id/review:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { driverCode, driverName, loadMeters, pourLocation, voucherNumber, notes, imageData, cancelled } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    if (trip.status === 'reviewed' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن تعديل تربة تمت مراجعتها بالفعل' });
    }

    // تحديث الحقول الأساسية
    if (driverCode !== undefined) trip.driverCode = driverCode?.trim() || '';
    if (driverName !== undefined) trip.driverName = driverName?.trim() || '';
    if (loadMeters !== undefined) trip.loadMeters = parseFloat(loadMeters);
    if (pourLocation !== undefined) trip.pourLocation = pourLocation?.trim();
    if (voucherNumber !== undefined) trip.voucherNumber = voucherNumber?.trim().toUpperCase() || '';
    if (notes !== undefined) trip.notes = notes?.trim();
    if (imageData !== undefined) trip.imageData = imageData;

    // التعامل مع الإلغاء والاستعادة
    if (cancelled !== undefined) {
      const allowedRoles = ['admin', 'gps', 'station_manager'];
      const canCancel = allowedRoles.includes(req.user.role);

      if (!canCancel) {
        return res.status(403).json({ success: false, message: 'غير مصرح لك بإلغاء التربات' });
      }

      // التحقق من صلاحية مدير المحطة
      if (req.user.role === 'station_manager') {
        const userStationId = req.user.stationId?._id || req.user.stationId;
        if (String(trip.stationId) !== String(userStationId)) {
          return res.status(403).json({ success: false, message: 'لا يمكنك إلغاء تربة من محطة أخرى' });
        }
      }

      if (cancelled === true && !trip.isCancelled) {
        // إلغاء التربة
        trip.isCancelled = true;
        trip.cancelledBy = req.user._id;
        trip.cancelledAt = getEgyptTime();
        trip.cancelReason = '';
        await createNotification(trip, 'trip_cancelled', req.user);
      } else if (cancelled === false && trip.isCancelled) {
        // استعادة التربة
        trip.isCancelled = false;
        trip.cancelledBy = null;
        trip.cancelledAt = null;
        trip.cancelReason = '';
        await createNotification(trip, 'trip_restored', req.user);
      }
    }

    trip.updatedAt = getEgyptTime();
    await trip.save();

    res.json({
      success: true,
      data: {
        _id: trip._id,
        driverCode: trip.driverCode,
        driverName: trip.driverName,
        loadMeters: trip.loadMeters,
        pourLocation: trip.pourLocation,
        voucherNumber: trip.voucherNumber,
        notes: trip.notes,
        cancelled: trip.isCancelled,
        updatedAt: trip.updatedAt
      },
      message: cancelled !== undefined
        ? (cancelled ? 'تم إلغاء التربة بنجاح' : 'تم استعادة التربة بنجاح')
        : 'تم تحديث التربة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /trips/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    if (trip.status === 'reviewed' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن حذف تربة تمت مراجعتها. فقط المدير يمكنه حذفها.' });
    }

    // ✅ حذف ملف الصورة إذا كان موجوداً
    if (trip.imagePath) {
      await imageHelper.deleteImageFile(trip.imagePath);
      console.log('✅ Deleted image file for trip:', id);
    }

    await createNotification(trip, 'trip_deleted', req.user);
    await Trip.findByIdAndDelete(id);

    res.json({ success: true, message: 'تم حذف التربة بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /trips/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});
// ==================== CANCEL/RESTORE TRIP ROUTES ====================

/**
 * PUT /api/trib-movement/trips/:id/cancel
 * إلغاء تربة
 * الصلاحيات: admin, gps, station_manager
 */
router.put('/trips/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    if (req.user.role === 'station_manager') {
      const userStationId = req.user.stationId?._id || req.user.stationId;
      if (String(trip.stationId) !== String(userStationId)) {
        return res.status(403).json({
          success: false,
          message: 'لا يمكنك إلغاء تربة من محطة أخرى'
        });
      }
    }

    if (trip.isCancelled) {
      return res.status(400).json({
        success: false,
        message: 'هذه التربة ملغية بالفعل'
      });
    }

    trip.isCancelled = true;
    trip.cancelledBy = req.user._id;
    trip.cancelledAt = getEgyptTime();
    trip.cancelReason = reason || '';
    trip.updatedAt = getEgyptTime();
    await trip.save();

    await createNotification(trip, 'trip_cancelled', req.user, reason);

    res.json({
      success: true,
      message: 'تم إلغاء التربة بنجاح',
      data: {
        _id: trip._id,
        isCancelled: trip.isCancelled,
        cancelledAt: trip.cancelledAt,
        cancelReason: trip.cancelReason
      }
    });

  } catch (err) {
    console.error('Error in PUT /trips/:id/cancel:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/trib-movement/trips/:id/restore
 * استعادة تربة ملغية
 * الصلاحيات: admin, gps, station_manager
 */
router.put('/trips/:id/restore', async (req, res) => {
  try {
    const { id } = req.params;

    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    if (req.user.role === 'station_manager') {
      const userStationId = req.user.stationId?._id || req.user.stationId;
      if (String(trip.stationId) !== String(userStationId)) {
        return res.status(403).json({
          success: false,
          message: 'لا يمكنك استعادة تربة من محطة أخرى'
        });
      }
    }

    if (!trip.isCancelled) {
      return res.status(400).json({
        success: false,
        message: 'هذه التربة غير ملغية'
      });
    }

    trip.isCancelled = false;
    trip.cancelledBy = null;
    trip.cancelledAt = null;
    trip.cancelReason = '';
    trip.updatedAt = getEgyptTime();
    await trip.save();

    await createNotification(trip, 'trip_restored', req.user);

    res.json({
      success: true,
      message: 'تم استعادة التربة بنجاح',
      data: {
        _id: trip._id,
        isCancelled: trip.isCancelled
      }
    });

  } catch (err) {
    console.error('Error in PUT /trips/:id/restore:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/trib-movement/trips/cancelled
 * جلب التربات الملغية
 */
router.get('/trips/cancelled', async (req, res) => {
  try {
    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    let query = { isCancelled: true };

    if (req.user.role === 'station_manager' && req.user.stationId) {
      query.stationId = req.user.stationId;
    }

    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const cancelledTrips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('cancelledBy', 'name email')
      .populate('createdBy', 'name email')
      .sort({ cancelledAt: -1 });

    res.json({
      success: true,
      data: cancelledTrips,
      count: cancelledTrips.length
    });

  } catch (err) {
    console.error('Error in GET /trips/cancelled:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== POUR LOCATIONS ROUTES ====================

// GET /pour-locations - جلب مواقع الصبة
router.get('/pour-locations', async (req, res) => {
  try {
    let query = {};

    if ((req.user.role === 'station_manager' || req.user.role === 'employee') && req.user.stationId) {
      query.stationId = req.user.stationId;
      query.isActive = true;
    } else if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const locations = await PourLocation.find(query)
      .populate('stationId', 'name')
      .sort({ name: 1 });

    res.json({ success: true, data: locations });
  } catch (err) {
    console.error('Error in GET /pour-locations:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /pour-locations/station/:stationId
router.get('/pour-locations/station/:stationId', async (req, res) => {
  try {
    const { stationId } = req.params;
    const { showAll } = req.query;

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({ success: false, message: 'معرف المحطة غير صالح' });
    }

    let query = { stationId: new mongoose.Types.ObjectId(stationId) };

    const isAdminOrGPS = req.user.role === 'admin' || req.user.role === 'gps';
    const userStationId = req.user.stationId?._id
      ? req.user.stationId._id
      : req.user.stationId;

    if (!isAdminOrGPS || showAll !== 'true') {
      if (req.user.role === 'station_manager') {
        if (String(userStationId) !== stationId) {
          return res.status(403).json({ success: false, message: 'غير مصرح لك بعرض مواقع محطة أخرى' });
        }
      }
      query.isActive = true;
    }

    const locations = await PourLocation.find(query).sort({ name: 1 });

    console.log(`📍 Found ${locations.length} pour locations for station ${stationId} (showAll: ${showAll === 'true'})`);
    res.json({ success: true, data: locations });
  } catch (err) {
    console.error('Error in GET /pour-locations/station/:stationId:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /pour-locations - إضافة موقع صبة جديد
router.post('/pour-locations', async (req, res) => {
  try {
    const { name, stationId, address, notes } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'اسم موقع الصبة مطلوب' });
    }

    let targetStationId = stationId;
    if (req.user.role === 'station_manager') {
      targetStationId = req.user.stationId;
    }

    if (!targetStationId) {
      return res.status(400).json({ success: false, message: 'المحطة مطلوبة' });
    }

    const station = await Station.findById(targetStationId);
    if (!station) {
      return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
    }

    const existing = await PourLocation.findOne({
      stationId: targetStationId,
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'هذا الموقع موجود مسبقاً في هذه المحطة' });
    }

    const location = new PourLocation({
      name: name.trim(),
      stationId: targetStationId,
      stationName: station.name,
      address: address?.trim() || '',
      notes: notes?.trim() || '',
      createdBy: req.user._id,
      updatedBy: req.user._id,
      createdAt: getEgyptTime(),
      updatedAt: getEgyptTime(),
      isActive: true
    });

    const saved = await location.save();

    res.status(201).json({
      success: true,
      data: saved,
      message: 'تم إضافة موقع الصبة بنجاح'
    });
  } catch (err) {
    console.error('Error in POST /pour-locations:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /pour-locations/:id - تعديل موقع صبة
router.put('/pour-locations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, notes, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الموقع غير صالح' });
    }

    const location = await PourLocation.findById(id);
    if (!location) {
      return res.status(404).json({ success: false, message: 'الموقع غير موجود' });
    }

    if (req.user.role === 'station_manager' && String(location.stationId) !== String(req.user.stationId)) {
      return res.status(403).json({ success: false, message: 'لا يمكنك تعديل موقع من محطة أخرى' });
    }

    if (name && name.trim() !== location.name) {
      const existing = await PourLocation.findOne({
        stationId: location.stationId,
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        _id: { $ne: id }
      });
      if (existing) {
        return res.status(409).json({ success: false, message: 'هذا الاسم موجود مسبقاً في هذه المحطة' });
      }
      location.name = name.trim();
    }

    if (address !== undefined) location.address = address?.trim() || '';
    if (notes !== undefined) location.notes = notes?.trim() || '';
    if (isActive !== undefined) location.isActive = isActive;

    location.updatedBy = req.user._id;
    location.updatedAt = getEgyptTime();

    await location.save();

    res.json({
      success: true,
      data: location,
      message: 'تم تعديل موقع الصبة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /pour-locations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /pour-locations/:id - حذف موقع صبة (Soft Delete)
router.delete('/pour-locations/:id', async (req, res) => {
  try {
    const { id } = req.params;

    console.log('=== DELETE POUR LOCATION ===');
    console.log('ID:', id);
    console.log('User Role:', req.user?.role);
    console.log('User StationId:', req.user?.stationId);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الموقع غير صالح' });
    }

    const location = await PourLocation.findById(id);
    if (!location) {
      return res.status(404).json({ success: false, message: 'الموقع غير موجود' });
    }

    console.log('Location found:', location.name, 'StationId:', location.stationId);

    const userStationId = req.user.stationId?._id
      ? String(req.user.stationId._id)
      : String(req.user.stationId);

    const locationStationId = String(location.stationId);

    console.log('User Station ID (extracted):', userStationId);
    console.log('Location Station ID:', locationStationId);

    let isAuthorized = false;

    if (req.user.role === 'station_manager') {
      if (userStationId === locationStationId) {
        isAuthorized = true;
        console.log('✅ Station manager authorized - location belongs to their station');
      } else {
        console.log('❌ Station mismatch');
        return res.status(403).json({ success: false, message: 'لا يمكنك حذف موقع من محطة أخرى' });
      }
    } else if (req.user.role === 'admin' || req.user.role === 'gps') {
      isAuthorized = true;
      console.log('✅ Admin/GPS authorized');
    } else {
      console.log('❌ Unauthorized role:', req.user.role);
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    location.isActive = false;
    location.updatedBy = req.user._id;
    location.updatedAt = getEgyptTime();
    await location.save();

    console.log('✅ SUCCESS: Location hidden successfully!');

    res.json({
      success: true,
      message: 'تم إخفاء موقع الصبة بنجاح'
    });
  } catch (err) {
    console.error('Error in DELETE /pour-locations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /pour-locations/:id/restore - استعادة موقع محذوف
router.put('/pour-locations/:id/restore', async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user.role !== 'gps') {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الموقع غير صالح' });
    }

    const location = await PourLocation.findById(id);
    if (!location) {
      return res.status(404).json({ success: false, message: 'الموقع غير موجود' });
    }

    location.isActive = true;
    location.updatedBy = req.user._id;
    location.updatedAt = getEgyptTime();
    await location.save();

    res.json({
      success: true,
      data: location,
      message: 'تم استعادة موقع الصبة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /pour-locations/:id/restore:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});



// ==================== ADMIN EDIT TRIP ROUTE ====================

router.put('/trips/:id/admin-edit', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      voucherNumber,
      employeeCode,
      driverCode,
      driverName,
      loadMeters,
      pourLocationId,
      pourLocation,
      notes,
      imageData
    } = req.body;

    // التحقق من الصلاحيات - فقط admin أو gps
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'gps')) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية. فقط المدير أو مشرف GPS يمكنه تعديل التربات.'
      });
    }

    // التحقق من صحة المعرف
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    // البحث عن التربة
    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    const egyptTime = getEgyptTime();
    const updatedFields = [];

    // 1. تحديث رقم البون
    if (voucherNumber !== undefined && voucherNumber.trim() !== '') {
      const newVoucher = voucherNumber.trim().toUpperCase();

      if (newVoucher !== trip.voucherNumber) {
        const existingTrip = await Trip.findOne({
          stationId: trip.stationId,
          voucherNumber: newVoucher,
          _id: { $ne: id },
          isCancelled: false
        });

        if (existingTrip) {
          return res.status(409).json({
            success: false,
            message: `رقم البون "${newVoucher}" موجود مسبقاً في نفس المحطة`
          });
        }

        trip.voucherNumber = newVoucher;
        updatedFields.push('رقم البون');
      }
    }

    // 2. تحديث كود الموظف
    if (employeeCode !== undefined && employeeCode.trim() !== '') {
      if (employeeCode.trim() !== trip.employeeCode) {
        const employee = await User.findOne({
          $or: [{ email: employeeCode.trim() }, { code: employeeCode.trim() }]
        });

        trip.employeeCode = employeeCode.trim();
        trip.employeeName = employee ? employee.name : '';
        updatedFields.push('كود الموظف');
      }
    }

    // 3. تحديث كود السائق واسمه
    if (driverCode !== undefined) {
      if (driverCode.trim() !== trip.driverCode) {
        trip.driverCode = driverCode.trim();
        updatedFields.push('كود السائق');
      }
    }

    if (driverName !== undefined) {
      if (driverName.trim() !== trip.driverName) {
        trip.driverName = driverName.trim();
        updatedFields.push('اسم السائق');
      }
    }

    // 4. تحديث الكمية
    if (loadMeters !== undefined && !isNaN(parseFloat(loadMeters))) {
      const newLoadMeters = parseFloat(loadMeters);
      if (newLoadMeters !== trip.loadMeters) {
        if (newLoadMeters <= 0) {
          return res.status(400).json({
            success: false,
            message: 'الكمية يجب أن تكون أكبر من 0'
          });
        }
        trip.loadMeters = newLoadMeters;
        updatedFields.push('الكمية');
      }
    }

    // 5. تحديث موقع الصبة
    if (pourLocationId !== undefined || pourLocation !== undefined) {
      let newPourLocation = trip.pourLocation;
      let newPourLocationId = trip.pourLocationId;

      if (pourLocationId && mongoose.Types.ObjectId.isValid(pourLocationId)) {
        const location = await PourLocation.findById(pourLocationId);
        if (location && location.isActive) {
          newPourLocationId = location._id;
          newPourLocation = location.name;
        }
      } else if (pourLocation && pourLocation.trim() !== '') {
        newPourLocationId = null;
        newPourLocation = pourLocation.trim();
      }

      if (newPourLocation !== trip.pourLocation || String(newPourLocationId) !== String(trip.pourLocationId)) {
        trip.pourLocationId = newPourLocationId;
        trip.pourLocation = newPourLocation;
        updatedFields.push('موقع الصبة');
      }
    }

    // 6. تحديث الملاحظات
    if (notes !== undefined) {
      if (notes.trim() !== (trip.notes || '')) {
        trip.notes = notes.trim();
        updatedFields.push('الملاحظات');
      }
    }

    // ============================================================
    // 7. تحديث الصورة - معدل لحفظ الصور في ملفات
    // ============================================================
    if (imageData !== undefined) {
      const oldImagePath = trip.imagePath;
      
      // حالة 1: تم إرسال صورة base64 جديدة
      if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image')) {
        // حذف الصورة القديمة إذا كانت في ملف
        if (oldImagePath) {
          await imageHelper.deleteImageFile(oldImagePath);
          console.log('✅ Deleted old image file:', oldImagePath);
        }
        
        // حفظ الصورة الجديدة في ملف
        const newImagePath = await imageHelper.saveImageToFile(
          imageData,
          trip._id.toString(),
          trip.voucherNumber
        );
        
        if (newImagePath) {
          trip.imagePath = newImagePath;
          trip.imageData = null;  // تنظيف البيانات القديمة
          updatedFields.push('الصورة (ملف)');
          console.log('✅ New image saved to file:', newImagePath);
        } else {
          // فشل الحفظ في ملف - نخزن كـ base64 (حالة نادرة)
          trip.imageData = imageData;
          trip.imagePath = null;
          updatedFields.push('الصورة (base64)');
          console.log('⚠️ Failed to save image to file, stored as base64');
        }
      } 
      // حالة 2: تم إرسال null أو string فارغ - حذف الصورة
      else if (!imageData || imageData === '') {
        if (oldImagePath) {
          await imageHelper.deleteImageFile(oldImagePath);
          console.log('✅ Deleted image file:', oldImagePath);
        }
        trip.imagePath = null;
        trip.imageData = null;
        updatedFields.push('حذف الصورة');
      }
      // حالة 3: تم إرسال مسار صورة موجود (لا داعي للتغيير)
      else if (imageData !== trip.imagePath && !imageData.startsWith('data:image')) {
        // صورة من مسار موجود (مثل /uploads/trips/xxx.jpg)
        trip.imagePath = imageData;
        updatedFields.push('تحديث مسار الصورة');
      }
    }

    // تحديث وقت التعديل
    trip.updatedAt = egyptTime;

    // إضافة سجل التعديل في الملاحظات
    if (updatedFields.length > 0) {
      const adminName = req.user.name || req.user.email || 'المدير';
      const editLog = `[${formatEgyptTime(egyptTime)}] تم تعديل بواسطة ${adminName}: ${updatedFields.join(', ')}`;
      trip.notes = trip.notes ? `${editLog}\n${trip.notes}` : editLog;
    }

    await trip.save();

    // تحديث الإشعار
    try {
      const notification = new Notification({
        title: '✏️ تم تعديل تربة',
        message: `تم تعديل التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${req.user.name || 'المدير'}`,
        type: 'trip_edited',
        tripId: trip._id,
        recipients: [trip.createdBy],
        tripNumber: trip.tripNumber || trip._id.toString().slice(-6),
        stationName: trip.stationName,
        loadMeters: trip.loadMeters,
        pourLocation: trip.pourLocation,
        notes: `تم تعديل: ${updatedFields.join(', ')}`,
        reviewedBy: { _id: req.user._id, name: req.user.name }
      });
      await notification.save();
    } catch (err) {
      console.error('Error creating edit notification:', err);
    }

    // إعادة البيانات المحدثة
    const updatedTrip = await Trip.findById(id)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('pourLocationId', 'name address');

    res.json({
      success: true,
      message: `تم تعديل التربة بنجاح (${updatedFields.length} تعديل)`,
      data: {
        _id: updatedTrip._id,
        tripNumber: updatedTrip.tripNumber,
        stationId: updatedTrip.stationId?._id || updatedTrip.stationId,
        stationName: updatedTrip.stationId?.name || 'غير محدد',
        truckCode: updatedTrip.truckCode,
        mixerId: updatedTrip.mixerId,
        mixerName: updatedTrip.mixerName || '',
        employeeCode: updatedTrip.employeeCode,
        employeeName: updatedTrip.employeeName,
        driverCode: updatedTrip.driverCode || '',
        driverName: updatedTrip.driverName || '',
        loadMeters: updatedTrip.loadMeters,
        voucherNumber: updatedTrip.voucherNumber || '',
        pourLocationId: updatedTrip.pourLocationId,
        pourLocation: updatedTrip.pourLocation,
        notes: updatedTrip.notes,
        status: updatedTrip.status,
        imageUrl: updatedTrip.imagePath || updatedTrip.imageData,  // الأولوية للمسار الجديد
        imagePath: updatedTrip.imagePath,
        imageData: updatedTrip.imageData,
        reviewedBy: updatedTrip.reviewedBy,
        reviewedByName: updatedTrip.reviewedByName || updatedTrip.reviewedBy?.name || '',
        reviewedAt: updatedTrip.reviewedAt,
        createdAt: updatedTrip.createdAt,
        createdAtFormatted: updatedTrip.createdAt ? formatEgyptTime(updatedTrip.createdAt) : null,
        updatedAt: updatedTrip.updatedAt,
        updatedAtFormatted: formatEgyptTime(updatedTrip.updatedAt)
      }
    });

  } catch (err) {
    console.error('Error in PUT /trips/:id/admin-edit:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});



module.exports = router;
