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

// ==================== HELPER FUNCTIONS ====================

// دالة للحصول على الوقت المحلي لمصر (UTC+2)
const getEgyptTime = () => {
  const now = new Date();
  const egyptTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));
  return egyptTime;
};

// دالة لتنسيق الوقت المصري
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

// دالة لضبط الوقت عند الحفظ
const setEgyptTimeForSave = (doc) => {
  const egyptTime = getEgyptTime();
  doc.createdAt = egyptTime;
  doc.updatedAt = egyptTime;
  return doc;
};

// ✅ دالة للحصول على النص العربي لدور المراجع
const getRoleLabel = (role) => {
  if (role === 'admin') return 'مدير';
  if (role === 'gps') return 'مشرف GPS';
  return role || '';
};

// دالة إنشاء إشعار جديد
const createNotification = async (trip, type, reviewer = null, notes = '') => {
  try {
    let title = '';
    let message = '';
    let recipients = [];

    if (type === 'new_trip') {
      title = '📦 تربة جديدة مسجلة';
      message = `تم تسجيل تربة جديدة من ${trip.stationName || 'محطة غير محددة'} بكمية ${trip.loadMeters} م³ إلى موقع ${trip.pourLocation}`;
      // إرسال إشعار لجميع مشرفي GPS والأدمن
      const gpsAdmins = await User.find({ role: { $in: ['gps', 'admin'] }, isActive: true }).select('_id');
      recipients = gpsAdmins.map(u => u._id);
    } else if (type === 'trip_reviewed') {
      title = '✅ تمت مراجعة التربة';
      message = `تمت مراجعة التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'}${notes ? ` مع ملاحظات: ${notes}` : ''}`;
      // إرسال إشعار للموظف الذي سجل التربة
      if (trip.createdBy) {
        recipients = [trip.createdBy];
      }
    } else if (type === 'trip_deleted') {
      title = '🗑️ تم حذف تربة';
      message = `تم حذف التربة رقم ${trip.tripNumber || trip._id.toString().slice(-6)} بواسطة ${reviewer?.name || 'المشرف'}`;
      // إرسال إشعار للموظف الذي سجل التربة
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

// GET /stations - جلب المحطات
router.get('/stations', async (req, res) => {
  try {
    console.log('📡 GET /stations - User:', req.user?.email);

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

// POST /stations - إضافة محطة جديدة
router.post('/stations', async (req, res) => {
  try {
    console.log('📡 POST /stations - User:', req.user?.email);
    console.log('📦 Body:', req.body);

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
    console.log('✅ Station created at Egypt time:', saved.createdAt);
    res.status(201).json({ success: true, data: saved, message: 'تم إضافة المحطة بنجاح', time: formatEgyptTime(saved.createdAt) });
  } catch (err) {
    console.error('Error in POST /stations:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /stations/:id - تعديل محطة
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

// DELETE /stations/:id - حذف محطة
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

    // حذف جميع البيانات المرتبطة بالمحطة
    const deletedMixers = await Mixer.deleteMany({ stationId });
    const deletedEmployees = await TribEmployee.deleteMany({ stationId });
    const deletedTrips = await Trip.deleteMany({ stationId });
    await User.updateMany({ stationId }, { $set: { stationId: null } });
    await Station.findByIdAndDelete(stationId);

    console.log(`✅ Station deleted: ${station.name}`);
    console.log(` - Deleted ${deletedMixers.deletedCount} mixers`);
    console.log(` - Deleted ${deletedEmployees.deletedCount} employees`);
    console.log(` - Deleted ${deletedTrips.deletedCount} trips`);

    res.json({
      success: true,
      message: 'تم حذف المحطة وجميع البيانات المرتبطة بها بنجاح',
      deletedCount: {
        mixers: deletedMixers.deletedCount,
        employees: deletedEmployees.deletedCount,
        trips: deletedTrips.deletedCount
      }
    });
  } catch (err) {
    console.error('Error in DELETE /stations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== MIXERS ROUTES ====================

// GET /mixers - جلب الخلاطات
router.get('/mixers', async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'employee' && req.user.stationId) {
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

// POST /mixers - إضافة خلاطة جديدة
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

// PUT /mixers/:id - تعديل خلاطة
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

    // التحقق من عدم تكرار الكود مع خلاطة أخرى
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

    // تحديث المحطة واسمها إذا تغيرت
    if (stationId && stationId !== String(mixer.stationId)) {
      if (!mongoose.Types.ObjectId.isValid(stationId)) {
        return res.status(400).json({ success: false, message: 'معرف المحطة غير صالح' });
      }
      const station = await Station.findById(stationId);
      if (!station) {
        return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
      }
      mixer.stationId = stationId;
      mixer.stationName = station.name;
    }

    mixer.updatedAt = getEgyptTime();
    await mixer.save();

    res.json({
      success: true,
      data: {
        _id: mixer._id,
        code: mixer.code,
        name: mixer.name,
        stationId: mixer.stationId,
        stationName: mixer.stationName,
        type: mixer.type,
        capacity: mixer.capacity,
        isActive: mixer.isActive,
        updatedAt: mixer.updatedAt
      },
      message: 'تم تعديل الخلاطة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /mixers/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /mixers/:id - حذف خلاطة
router.delete('/mixers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف الخلاطة غير صالح' });
    }

    // ✅ bypass Mongoose middleware كلياً
    const result = await Mixer.collection.deleteOne({
      _id: new mongoose.Types.ObjectId(id)
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'الخلاطة غير موجودة' });
    }

    console.log(`✅ Mixer deleted: ${id}`);
    res.json({ success: true, message: 'تم حذف الخلاطة بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /mixers/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== EMPLOYEES ROUTES ====================

// GET /employees - جلب الموظفين
router.get('/employees', async (req, res) => {
  try {
    let query = { role: 'employee' };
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
      createdAt: emp.createdAt,
      createdAtFormatted: emp.createdAt ? formatEgyptTime(emp.createdAt) : null
    }));

    res.json({ success: true, data: formattedEmployees });
  } catch (err) {
    console.error('Error in GET /employees:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /employees - إضافة موظف جديد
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

// PUT /employees/:id - تعديل موظف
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

// DELETE /employees/:id - حذف موظف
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
// ⚠️ تنبيه مهم جداً: ترتيب الـ routes مهم جداً في Express
// الـ routes الثابتة (pending, statistics) لازم تيجي قبل (:id)
// لأن Express بياخد "pending" و"statistics" كـ :id لو اتأخروا

// GET /trips/pending - جلب التربات التي تحتاج مراجعة
// ⚠️ لازم يكون قبل GET /trips/:id
router.get('/trips/pending', async (req, res) => {
  try {
    // التحقق من صلاحيات المستخدم
    if (!req.user || (req.user.role !== 'gps' && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    let query = { status: 'pending' };
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    const pendingTrips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('createdBy', 'name email')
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

// GET /trips/statistics - إحصائيات التربات
// ⚠️ لازم يكون قبل GET /trips/:id
router.get('/trips/statistics', async (req, res) => {
  try {
    let query = {};

    if (req.user && req.user.role === 'employee' && req.user.stationId) {
      query.stationId = req.user.stationId;
    }

    // فلترة حسب التاريخ إذا تم إرسالها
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

// GET /trips - جلب التربات (مع الصور وحقول السائق والمراجعة)
router.get('/trips', async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'employee' && req.user.stationId) {
      query.stationId = req.user.stationId;
    }
    if (req.query.stationId && mongoose.Types.ObjectId.isValid(req.query.stationId)) {
      query.stationId = req.query.stationId;
    }

    // فلترة حسب الحالة إذا تم طلبها
    if (req.query.status && ['pending', 'reviewed'].includes(req.query.status)) {
      query.status = req.query.status;
    }

    const trips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);

    const formattedTrips = trips.map(trip => ({
      _id: trip._id,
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
      pourLocation: trip.pourLocation,
      notes: trip.notes,
      status: trip.status || 'pending',
      imageUrl: trip.imageUrl,
      imageData: trip.imageData,
      reviewedBy: trip.reviewedBy,
      // ✅ الأولوية: الحقل المحفوظ في DB أولاً، ثم الـ populate كـ fallback
      reviewedByName: trip.reviewedByName || trip.reviewedBy?.name || '',
      // ✅ دور المراجع - من الحقل المحفوظ أو من الـ populate
      reviewedByRole: trip.reviewedByRole || trip.reviewedBy?.role || '',
      // ✅ نص دور المراجع بالعربي للعرض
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

// GET /trips/:id - جلب تربة محددة
// ⚠️ لازم يكون بعد /trips/pending و /trips/statistics
router.get('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role')
      .populate('createdBy', 'name email');

    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    const formattedTrip = {
      _id: trip._id,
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
      pourLocation: trip.pourLocation,
      notes: trip.notes,
      status: trip.status || 'pending',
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

// POST /trips - تسجيل تربة جديدة (مع دعم الصور وحقول السائق)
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
      pourLocation,
      notes,
      imageData
    } = req.body;

    console.log('📝 Registering trip with mixerId:', mixerId);
    console.log('🚛 Driver code:', driverCode);
    console.log('📸 Image received:', imageData ? 'Yes (length: ' + imageData.length + ')' : 'No');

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

    // إذا تم إرسال mixerId، جلب بيانات الخلاطة
    let finalTruckCode = truckCode;
    let mixerName = '';
    if (mixerId) {
      const mixer = await Mixer.findById(mixerId);
      if (mixer) {
        finalTruckCode = mixer.code;
        mixerName = mixer.name;
        console.log('✅ Mixer found:', mixer.code, '-', mixer.name);
      }
    }

    if (!finalTruckCode) {
      return res.status(400).json({ success: false, message: 'كود العربية مطلوب' });
    }
    if (!loadMeters || loadMeters <= 0) {
      return res.status(400).json({ success: false, message: 'كمية الحمولة يجب أن تكون أكبر من 0' });
    }
    if (!pourLocation) {
      return res.status(400).json({ success: false, message: 'موقع الصبة مطلوب' });
    }

    // جلب اسم الموظف المسجل
    let employeeName = '';
    const employee = await User.findOne({ $or: [{ email: employeeCode }, { code: employeeCode }] });
    if (employee) {
      employeeName = employee.name;
    }

    const egyptTime = getEgyptTime();

    // توليد رقم تربة فريد
    const tripNumber = `TRB-${Date.now().toString().slice(-8)}`;

    const trip = new Trip({
      tripNumber,
      stationId,
      stationName: station.name,
      mixerId: mixerId || null,
      truckCode: finalTruckCode.trim().toUpperCase(),
      mixerName,
      employeeCode,
      employeeName,
      driverCode: driverCode?.trim() || '',
      driverName: driverName?.trim() || driverCode?.trim() || '',
      loadMeters: parseFloat(loadMeters),
      pourLocation: pourLocation.trim(),
      notes: notes?.trim(),
      imageData: imageData || null,
      status: 'pending',
      createdBy: req.user?._id,
      createdAt: egyptTime,
      updatedAt: egyptTime
    });

    const saved = await trip.save();

    // إنشاء إشعار للمشرفين (GPS و Admin)
    await createNotification(saved, 'new_trip');

    console.log('✅ Trip saved successfully:', saved.tripNumber);
    console.log('✅ Trip status:', saved.status);

    res.status(201).json({
      success: true,
      data: {
        _id: saved._id,
        tripNumber: saved.tripNumber,
        stationId: saved.stationId,
        stationName: saved.stationName,
        truckCode: saved.truckCode,
        mixerName: saved.mixerName,
        employeeCode: saved.employeeCode,
        employeeName: saved.employeeName,
        driverCode: saved.driverCode,
        driverName: saved.driverName,
        loadMeters: saved.loadMeters,
        pourLocation: saved.pourLocation,
        imageData: saved.imageData,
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

// PUT /trips/:id/review - مراجعة تربة
router.put('/trips/:id/review', async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    // التحقق من صلاحيات المستخدم (يجب أن يكون GPS أو Admin)
    if (!req.user || (req.user.role !== 'gps' && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية. فقط مشرف GPS أو المدير يمكنه مراجعة التربات'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    // التحقق من أن التربة لم تتم مراجعتها من قبل
    if (trip.status === 'reviewed') {
      return res.status(400).json({ success: false, message: 'هذه التربة تمت مراجعتها بالفعل' });
    }

    const egyptTime = getEgyptTime();

    // ✅ اسم المراجع ودوره - محفوظين مباشرة في الـ document
    const reviewerName = req.user.name || req.user.email || '';
    const reviewerRole = req.user.role || '';

    // ✅ تحديث حالة التربة مع حفظ اسم المراجع ودوره في DB مباشرة
    trip.status = 'reviewed';
    trip.reviewedBy = req.user._id;
    trip.reviewedByName = reviewerName;        // ✅ محفوظ كـ String في DB
    trip.reviewedByRole = reviewerRole;        // ✅ دور المراجع محفوظ في DB
    trip.reviewedAt = egyptTime;
    trip.reviewNotes = notes?.trim() || '';
    trip.updatedAt = egyptTime;

    await trip.save();

    // إنشاء إشعار للموظف الذي سجل التربة
    await createNotification(trip, 'trip_reviewed', req.user, notes);

    console.log('✅ Trip reviewed successfully by:', req.user.email);
    console.log('✅ Reviewer name saved:', reviewerName, '| Role:', reviewerRole);
    console.log('✅ Trip ID:', trip._id, 'Status:', trip.status);

    // إعادة البيانات الكاملة للتربة بعد المراجعة مع populate
    const updatedTrip = await Trip.findById(id)
      .populate('stationId', 'name')
      .populate('reviewedBy', 'name email role');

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
        pourLocation: updatedTrip.pourLocation,
        notes: updatedTrip.notes,
        status: updatedTrip.status,
        imageUrl: updatedTrip.imageUrl,
        imageData: updatedTrip.imageData,
        reviewedBy: updatedTrip.reviewedBy,
        // ✅ الاسم من الحقل المحفوظ في DB - مضمون 100%
        reviewedByName: updatedTrip.reviewedByName || updatedTrip.reviewedBy?.name || reviewerName,
        // ✅ الدور من الحقل المحفوظ في DB
        reviewedByRole: updatedTrip.reviewedByRole || updatedTrip.reviewedBy?.role || reviewerRole,
        // ✅ نص الدور بالعربي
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

// PUT /trips/:id - تحديث تربة (تعديل البيانات)
router.put('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { driverCode, driverName, loadMeters, pourLocation, notes, imageData } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'معرف التربة غير صالح' });
    }

    const trip = await Trip.findById(id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }

    // فقط المسؤول أو من لم تتم مراجعتها يمكنه التعديل
    if (trip.status === 'reviewed' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن تعديل تربة تمت مراجعتها بالفعل' });
    }

    if (driverCode !== undefined) trip.driverCode = driverCode?.trim() || '';
    if (driverName !== undefined) trip.driverName = driverName?.trim() || '';
    if (loadMeters !== undefined) trip.loadMeters = parseFloat(loadMeters);
    if (pourLocation !== undefined) trip.pourLocation = pourLocation?.trim();
    if (notes !== undefined) trip.notes = notes?.trim();
    if (imageData !== undefined) trip.imageData = imageData;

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
        notes: trip.notes,
        updatedAt: trip.updatedAt
      },
      message: 'تم تحديث التربة بنجاح'
    });
  } catch (err) {
    console.error('Error in PUT /trips/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /trips/:id - حذف تربة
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

    // لا يمكن حذف تربة تمت مراجعتها إلا بواسطة Admin
    if (trip.status === 'reviewed' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'لا يمكن حذف تربة تمت مراجعتها. فقط المدير يمكنه حذفها.' });
    }

    // إنشاء إشعار بالحذف
    await createNotification(trip, 'trip_deleted', req.user);

    await Trip.findByIdAndDelete(id);

    console.log(`✅ Trip deleted by ${req.user.email}: ${trip.tripNumber || trip._id}`);

    res.json({ success: true, message: 'تم حذف التربة بنجاح' });
  } catch (err) {
    console.error('Error in DELETE /trips/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;