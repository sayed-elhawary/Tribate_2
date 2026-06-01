const express = require('express');
const mongoose = require('mongoose');
const Camera = require('../models/Camera');

const router = express.Router();

// ====================== helper: بيرجع query يشتغل مع String و ObjectId ======================
function buildIdQuery(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ _id: new mongoose.Types.ObjectId(id) }, { _id: id }] };
  }
  return { _id: id };
}

// ====================== DEBUG ROUTE ======================
router.get('/debug', async (req, res) => {
  try {
    const allCameras = await Camera.find({}, '_id location simNumber numCameras')
                                  .sort({ createdAt: -1 })
                                  .lean();

    const result = allCameras.map(cam => ({
      id: cam._id.toString(),
      location: cam.location || '',
      simNumber: cam.simNumber || '',
      numCameras: cam.numCameras || 0
    }));

    res.json({ total: result.length, cameras: result });
  } catch (err) {
    console.error('Debug error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ====================== GET all cameras ======================
router.get('/', async (req, res) => {
  try {
    const cameras = await Camera.find().sort({ createdAt: -1 });
    res.json(cameras);
  } catch (err) {
    console.error('Error fetching cameras:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء جلب بيانات الكاميرات' });
  }
});

// ====================== GET single camera by ID ======================
router.get('/:id', async (req, res) => {
  try {
    const camera = await Camera.findOne(buildIdQuery(req.params.id));
    if (!camera) {
      return res.status(404).json({ success: false, message: 'الكاميرا غير موجودة' });
    }
    res.json(camera);
  } catch (err) {
    console.error('Error fetching camera by ID:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء جلب بيانات الكاميرا' });
  }
});

// ====================== POST - Create New Camera ======================
router.post('/', async (req, res) => {
  try {
    const {
      location, cameraType_mm, cameraType_4m, cameraType_5m, cameraType_6m,
      stabilizer, usb, inverter, routerType, screenType,
      switchVoltage, switchPorts, simNumber, simSerial, renewalDate, notes
    } = req.body;

    if (!location?.trim() || !simNumber?.trim()) {
      return res.status(400).json({ success: false, message: 'الموقع ورقم الشريحة حقول مطلوبة' });
    }

    const numCameras =
      (parseInt(cameraType_mm) || 0) +
      (parseInt(cameraType_4m) || 0) +
      (parseInt(cameraType_5m) || 0) +
      (parseInt(cameraType_6m) || 0);

    const newCamera = new Camera({
      location: location.trim(),
      cameraType_mm: parseInt(cameraType_mm) || 0,
      cameraType_4m: parseInt(cameraType_4m) || 0,
      cameraType_5m: parseInt(cameraType_5m) || 0,
      cameraType_6m: parseInt(cameraType_6m) || 0,
      numCameras,
      stabilizer: stabilizer?.trim() || '',
      usb: usb?.trim() || '',
      inverter: inverter?.trim() || '',
      routerType: routerType?.trim() || '',
      screenType: screenType?.trim() || '',
      switchVoltage: switchVoltage?.trim() || '',
      switchPorts: switchPorts?.trim() || '',
      simNumber: simNumber.trim(),
      simSerial: simSerial?.trim() || '',
      renewalDate: renewalDate || null,
      notes: notes?.trim() || ''
    });

    await newCamera.save();

    res.status(201).json({ success: true, message: 'تم إضافة الكاميرا بنجاح', data: newCamera });
  } catch (err) {
    console.error('Error creating camera:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء إضافة الكاميرا: ' + err.message });
  }
});

// ====================== PUT - Update Camera ======================
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  console.log('🔥 PUT /api/cameras/:id HIT - ID:', id);
  console.log('📦 Body:', JSON.stringify(req.body, null, 2));

  try {
    // ✅ بيدور بـ String أو ObjectId
    const existingCamera = await Camera.findOne(buildIdQuery(id));
    if (!existingCamera) {
      console.log('❌ Camera not found:', id);
      return res.status(404).json({ success: false, message: 'الكاميرا غير موجودة', idReceived: id });
    }

    const updateData = {
      ...req.body,
      numCameras:
        (parseInt(req.body.cameraType_mm) || 0) +
        (parseInt(req.body.cameraType_4m) || 0) +
        (parseInt(req.body.cameraType_5m) || 0) +
        (parseInt(req.body.cameraType_6m) || 0)
    };

    // ✅ استخدم findOneAndUpdate مع نفس الـ query
    const updatedCamera = await Camera.findOneAndUpdate(
      buildIdQuery(id),
      updateData,
      { new: true }
    );

    console.log('✅ Camera updated successfully:', updatedCamera._id);
    res.json({ success: true, message: 'تم تعديل بيانات الكاميرا بنجاح', data: updatedCamera });
  } catch (err) {
    console.error('Update error:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء التعديل: ' + err.message });
  }
});

// ====================== DELETE - Delete Camera ======================
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  console.log('🗑️ DELETE /api/cameras/:id HIT - ID received:', id);

  try {
    // ✅ بيدور بـ String أو ObjectId بدون ما يرفض
    const deletedCamera = await Camera.findOneAndDelete(buildIdQuery(id));

    if (!deletedCamera) {
      console.log('❌ Camera not found with ID:', id);
      return res.status(404).json({ success: false, message: 'الكاميرا غير موجودة', id });
    }

    console.log('✅ Camera deleted successfully:', deletedCamera._id);
    res.json({ success: true, message: 'تم حذف الكاميرا بنجاح', deletedId: deletedCamera._id });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء حذف الكاميرا: ' + err.message });
  }
});

module.exports = router;