// routes/equipmentSims.js
const express = require('express');
const mongoose = require('mongoose');
const EquipmentSim = require('../models/EquipmentSim');
const router = express.Router();

// ====================== helper: يشتغل مع String و ObjectId ======================
function buildIdQuery(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ _id: new mongoose.Types.ObjectId(id) }, { _id: id }] };
  }
  return { _id: id };
}

// GET all equipment sims
router.get('/', async (req, res) => {
  try {
    const { equipmentName } = req.query;
    let query = {};

    if (equipmentName && equipmentName.trim() !== '') {
      query.equipmentName = equipmentName.trim();
      console.log(`🔍 بحث دقيق عن: "${equipmentName}"`);
    }

    const equipmentSims = await EquipmentSim.find(query)
      .sort({ createdAt: -1 })
      .lean();

    console.log(`✅ تم جلب ${equipmentSims.length} سجل`);
    res.json(equipmentSims);
  } catch (err) {
    console.error('❌ خطأ في جلب البيانات:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب البيانات', error: err.message });
  }
});

// POST new equipment sim
router.post('/', async (req, res) => {
  try {
    const body = { ...req.body };

    const cleanDate = (value) => {
      if (!value || String(value).trim() === '') return null;
      let str = String(value).trim();
      str = str.replace(/^0(\d{1,2})\//, '$1/');
      str = str.split(' ')[0].trim();
      const date = new Date(str);
      return isNaN(date.getTime()) ? null : date;
    };

    body.packageRenewalDate = cleanDate(body.packageRenewalDate);
    body.subscriptionRenewalDate = cleanDate(body.subscriptionRenewalDate);

    const fieldsToClean = ['location', 'deviceType', 'simType', 'deviceSerial', 'simNumber', 'simSerial', 'notes'];
    fieldsToClean.forEach(field => {
      if (body[field] !== undefined) {
        body[field] = String(body[field]).trim() || '';
      }
    });

    if (!body.equipmentName || String(body.equipmentName).trim() === '' ||
        String(body.equipmentName).trim() === 'غير مسمى') {
      return res.status(422).json({ message: 'اسم المعدة مطلوب', error: 'equipmentName is required' });
    }

    const newItem = new EquipmentSim(body);

    const validationError = newItem.validateSync();
    if (validationError) {
      return res.status(422).json({ message: 'بعض الحقول غير صالحة', errors: validationError.errors, skipped: true });
    }

    await newItem.save();
    console.log('✅ تم إضافة سجل جديد:', newItem.equipmentName);
    res.status(201).json({ message: 'تم إضافة شريحة المعدة بنجاح', equipmentSim: newItem });

  } catch (err) {
    console.error('❌ خطأ في الإضافة:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الإضافة', error: err.message });
  }
});

// PUT update - ✅ مصلح مع String و ObjectId
router.put('/:id', async (req, res) => {
  try {
    const body = { ...req.body };

    const cleanDate = (value) => {
      if (!value || String(value).trim() === '') return null;
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    };

    body.packageRenewalDate = cleanDate(body.packageRenewalDate);
    body.subscriptionRenewalDate = cleanDate(body.subscriptionRenewalDate);

    // ✅ بيدور بـ String أو ObjectId
    const updated = await EquipmentSim.findOneAndUpdate(
      buildIdQuery(req.params.id),
      body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }

    console.log('✅ تم تحديث سجل:', updated.equipmentName);
    res.json({ message: 'تم التعديل بنجاح', equipmentSim: updated });
  } catch (err) {
    console.error('❌ خطأ في التعديل:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء التعديل', error: err.message });
  }
});

// Delete all - لازم يكون قبل /:id
router.delete('/all', async (req, res) => {
  console.log('=== طلب حذف جميع السجلات ===');
  try {
    const result = await EquipmentSim.deleteMany({});
    console.log(`✅ تم حذف ${result.deletedCount} سجل`);
    res.json({ message: 'تم حذف جميع السجلات بنجاح', deletedCount: result.deletedCount });
  } catch (err) {
    console.error('❌ خطأ في حذف جميع السجلات:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء حذف جميع السجلات', error: err.message });
  }
});

// Delete single - ✅ مصلح مع String و ObjectId
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (id === 'all') {
      return res.status(400).json({ message: 'استخدم /all لحذف جميع السجلات' });
    }

    // ✅ بيدور بـ String أو ObjectId
    const deleted = await EquipmentSim.findOneAndDelete(buildIdQuery(id));

    if (!deleted) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }

    console.log('✅ تم حذف سجل:', deleted.equipmentName);
    res.json({ message: 'تم الحذف بنجاح', deletedId: id });
  } catch (err) {
    console.error('❌ خطأ في الحذف:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف', error: err.message });
  }
});

module.exports = router;