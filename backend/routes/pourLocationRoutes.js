// backend/routes/pourLocationRoutes.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const PourLocation = require('../models/PourLocation');
const Station = require('../models/Station');

const getEgyptTime = () => {
  const now = new Date();
  return new Date(now.getTime() + (2 * 60 * 60 * 1000));
};

// Helper function to find location by any ID type
const findLocationById = async (id) => {
  try {
    if (id && id.length === 24 && mongoose.Types.ObjectId.isValid(id)) {
      const location = await PourLocation.findById(id);
      if (location) return location;
    }
    return await PourLocation.findOne({ _id: id });
  } catch (err) {
    return await PourLocation.findOne({ _id: id });
  }
};

// GET / - جلب مواقع الصبة
router.get('/', async (req, res) => {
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

// GET /station/:stationId - جلب مواقع محطة معينة
router.get('/station/:stationId', async (req, res) => {
  try {
    const { stationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({ success: false, message: 'معرف المحطة غير صالح' });
    }

    let query = { stationId };

    if (req.user.role === 'station_manager' || req.user.role === 'employee') {
      query.isActive = true;
    }

    const locations = await PourLocation.find(query).sort({ name: 1 });

    res.json({ success: true, data: locations });
  } catch (err) {
    console.error('Error in GET /pour-locations/station/:stationId:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST / - إضافة موقع صبة
router.post('/', async (req, res) => {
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

    await location.save();
    res.status(201).json({ success: true, data: location, message: 'تم إضافة موقع الصبة بنجاح' });
  } catch (err) {
    console.error('Error in POST /pour-locations:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /:id - تعديل موقع صبة
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, notes, isActive } = req.body;

    const location = await findLocationById(id);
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
        _id: { $ne: location._id }
      });
      if (existing) {
        return res.status(409).json({ success: false, message: 'هذا الاسم موجود مسبقاً في هذه المحطة' });
      }
      location.name = name.trim();
    }

    if (address !== undefined) location.address = address?.trim() || '';
    if (notes !== undefined) location.notes = notes?.trim() || '';
    
    if (isActive !== undefined && (req.user.role === 'admin' || req.user.role === 'gps')) {
      location.isActive = isActive;
    }

    location.updatedBy = req.user._id;
    location.updatedAt = getEgyptTime();

    await location.save();
    res.json({ success: true, data: location, message: 'تم تعديل الموقع بنجاح' });
  } catch (err) {
    console.error('Error in PUT /pour-locations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /:id - حذف موقع صبة (Soft Delete)
// DELETE /:id - حذف موقع صبة (Soft Delete)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    console.log('=== DELETE POUR LOCATION - pourLocationRoutes ===');
    console.log('ID:', id);
    console.log('User Role:', req.user?.role);
    console.log('User StationId:', req.user?.stationId);
    console.log('Full User:', req.user ? { id: req.user._id, email: req.user.email } : null);

    const location = await findLocationById(id);

    if (!location) {
      console.log('❌ Location not found with ID:', id);
      return res.status(404).json({ success: false, message: 'الموقع غير موجود' });
    }

    console.log('✅ Location found:', location.name, 'StationId:', location.stationId);

    // ========== التحقق المعدل من الصلاحيات ==========
    // الحالة 1: مدير محطة
    if (req.user.role === 'station_manager') {
      // يجب أن يكون الموقع تابعاً لمحطة المدير
      if (String(location.stationId) !== String(req.user.stationId)) {
        console.log('❌ Station mismatch - Location Station:', location.stationId, 'User Station:', req.user.stationId);
        return res.status(403).json({ success: false, message: 'لا يمكنك حذف موقع من محطة أخرى' });
      }
      // ✅ مدير المحطة مصرح له بالحذف (إخفاء) المواقع الخاصة بمحطته
      console.log('✅ Station manager authorized to delete location in their station');
    }
    // الحالة 2: Admin أو GPS
    else if (req.user.role === 'admin' || req.user.role === 'gps') {
      console.log('✅ Admin/GPS authorized to delete location');
    }
    // الحالة 3: أي دور آخر غير مصرح له
    else {
      console.log('❌ Unauthorized role:', req.user.role);
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }
    // ================================================

    // SOFT DELETE
    location.isActive = false;
    location.updatedBy = req.user._id;
    location.updatedAt = getEgyptTime();
    await location.save();

    console.log('✅ SUCCESS: Location hidden successfully!');
    console.log('========================================');

    res.json({
      success: true,
      message: 'تم إخفاء موقع الصبة بنجاح'
    });
  } catch (err) {
    console.error('Error in DELETE /pour-locations/:id:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /:id - حذف موقع صبة (Soft Delete)
// PUT /:id/restore - استعادة موقع محذوف (للمشرف فقط)
router.put('/:id/restore', async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user.role !== 'gps') {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بهذه العملية' });
    }

    const location = await findLocationById(id);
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

module.exports = router;
