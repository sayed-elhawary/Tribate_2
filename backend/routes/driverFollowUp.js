const express = require('express');
const DriverFollowUp = require('../models/DriverFollowUp');
const router = express.Router();

// ====================== GET جميع السائقين ======================
router.get('/', async (req, res) => {
  try {
    const drivers = await DriverFollowUp.find().sort({ code: 1 });
    res.json(drivers);
  } catch (err) {
    console.error('Error fetching drivers:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات السائقين'
    });
  }
});

// ====================== GET سائق واحد ======================
router.get('/:id', async (req, res) => {
  try {
    const driver = await DriverFollowUp.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'السائق غير موجود'
      });
    }
    res.json(driver);
  } catch (err) {
    console.error('Error fetching driver:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات السائق'
    });
  }
});

// ====================== POST إضافة سائق جديد ======================
router.post('/', async (req, res) => {
  try {
    console.log('POST Body received:', req.body);

    const {
      code,
      carType,
      management,
      delegateName,
      delegateDirections,   // ← الحقل الجديد
      plateNumber,
      driverName,
      phoneNumber,
      notes,
      carCategory,
      status
    } = req.body;

    if (!code || !carType || !plateNumber) {
      return res.status(400).json({
        success: false,
        message: 'الكود ونوع السيارة ورقم اللوحة حقول مطلوبة'
      });
    }

    // التحقق من تكرار الكود
    const existingDriver = await DriverFollowUp.findOne({
      code: code.toUpperCase().trim()
    });

    if (existingDriver) {
      return res.status(409).json({
        success: false,
        message: 'هذا الكود موجود بالفعل'
      });
    }

    const newDriver = new DriverFollowUp({
      code: code.toUpperCase().trim(),
      carType: carType.trim(),
      management: management ? management.trim() : '',
      delegateName: delegateName ? delegateName.trim() : '',
      delegateDirections: delegateDirections ? delegateDirections.trim() : '',   // ← الحقل الجديد
      plateNumber: plateNumber.trim(),
      driverName: driverName ? driverName.trim() : '',
      phoneNumber: phoneNumber ? phoneNumber.trim() : '',
      notes: notes ? notes.trim() : '',
      carCategory: carCategory || 'ملاكي',
      status: status || 'نشطة'
    });

    await newDriver.save();

    console.log('New driver created successfully:', newDriver);

    res.status(201).json({
      success: true,
      message: 'تم إضافة السائق بنجاح',
      data: newDriver
    });
  } catch (err) {
    console.error('Error creating driver:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إضافة السائق: ' + err.message
    });
  }
});

// ====================== PUT تعديل سائق ======================
router.put('/:id', async (req, res) => {
  try {
    console.log('PUT Body received:', req.body);

    const { id } = req.params;
    const {
      code,
      carType,
      management,
      delegateName,
      delegateDirections,     // ← الحقل الجديد
      plateNumber,
      driverName,
      phoneNumber,
      notes,
      carCategory,
      status
    } = req.body;

    // التحقق من وجود السائق
    const existingDriver = await DriverFollowUp.findById(id);
    if (!existingDriver) {
      return res.status(404).json({
        success: false,
        message: 'السائق غير موجود'
      });
    }

    // التحقق من تكرار الكود إذا تم تغييره
    if (code) {
      const normalizedCode = code.toUpperCase().trim();
      if (normalizedCode !== existingDriver.code) {
        const duplicate = await DriverFollowUp.findOne({
          code: normalizedCode,
          _id: { $ne: id }
        });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'هذا الكود موجود بالفعل'
          });
        }
      }
    }

    // تحديث البيانات
    const updatedDriver = await DriverFollowUp.findByIdAndUpdate(
      id,
      {
        code: code ? code.toUpperCase().trim() : undefined,
        carType: carType ? carType.trim() : undefined,
        management: management ? management.trim() : undefined,
        delegateName: delegateName !== undefined ? delegateName.trim() : undefined,
        delegateDirections: delegateDirections !== undefined ? delegateDirections.trim() : undefined,   // ← الحقل الجديد
        plateNumber: plateNumber ? plateNumber.trim() : undefined,
        driverName: driverName ? driverName.trim() : undefined,
        phoneNumber: phoneNumber ? phoneNumber.trim() : undefined,
        notes: notes ? notes.trim() : undefined,
        carCategory: carCategory || undefined,
        status: status || undefined
      },
      {
        new: true,
        runValidators: true,
        overwrite: false
      }
    );

    if (!updatedDriver) {
      return res.status(404).json({
        success: false,
        message: 'فشل في تحديث السائق'
      });
    }

    console.log('Driver updated successfully:', updatedDriver);

    res.json({
      success: true,
      message: 'تم تعديل البيانات بنجاح',
      data: updatedDriver
    });
  } catch (err) {
    console.error('Error updating driver:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل البيانات: ' + err.message
    });
  }
});

// ====================== DELETE حذف سائق ======================
router.delete('/:id', async (req, res) => {
  try {
    const deletedDriver = await DriverFollowUp.findByIdAndDelete(req.params.id);
    if (!deletedDriver) {
      return res.status(404).json({
        success: false,
        message: 'السائق غير موجود'
      });
    }
    res.json({
      success: true,
      message: 'تم الحذف بنجاح'
    });
  } catch (err) {
    console.error('Error deleting driver:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء الحذف: ' + err.message
    });
  }
});

module.exports = router;