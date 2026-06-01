const express = require('express');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const CompanyEquipment = require('../models/CompanyEquipment');

// إعداد مجلد الرفع
const uploadDir = path.join(__dirname, '..', 'uploads', 'excel');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// إعداد Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `equipment_${Date.now()}_${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files allowed'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Auth Middleware
const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'غير مصرح به' });
    }
    req.user = { id: '69db02b761912bab76c51916', role: 'admin' };
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'خطأ في المصادقة' });
  }
};

// GET جميع المعدات - مرتبة حسب تاريخ الإنشاء (الأحدث أولاً)
router.get('/', auth, async (req, res) => {
  try {
    const equipment = await CompanyEquipment.find().sort({ createdAt: -1 }); // -1 = الأحدث أولاً
    res.json({ success: true, data: equipment, count: equipment.length });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطأ في جلب البيانات' });
  }
});

// باقي الروابط (POST, PUT, DELETE) بدون تغيير
router.post('/', auth, async (req, res) => {
  try {
    const equipment = new CompanyEquipment({ ...req.body, createdBy: req.user.id });
    await equipment.save();
    res.status(201).json({ success: true, data: equipment, message: 'تم الإضافة بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const equipment = await CompanyEquipment.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!equipment) {
      return res.status(404).json({ success: false, message: 'المعدة غير موجودة' });
    }
    res.json({ success: true, data: equipment, message: 'تم التعديل بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const equipment = await CompanyEquipment.findByIdAndDelete(req.params.id);
    if (!equipment) {
      return res.status(404).json({ success: false, message: 'المعدة غير موجودة' });
    }
    res.json({ success: true, message: 'تم الحذف بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطأ في الحذف' });
  }
});

router.delete('/delete-all', auth, async (req, res) => {
  console.log('🔥 DELETE-ALL CALLED! 🔥');
  try {
    const result = await CompanyEquipment.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} documents`);
    res.json({
      success: true,
      message: `✅ تم حذف ${result.deletedCount} معدة`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// رفع ملف Excel (محسن)
router.post('/upload-excel', auth, upload.single('file'), async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'الرجاء اختيار ملف' });
    }

    filePath = req.file.path;
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: "" });

    if (!data || data.length < 2) {
      return res.status(400).json({ success: false, message: 'الملف فارغ أو لا يحتوي على بيانات' });
    }

    const savedRecords = [];
    const errors = [];

    const parseExcelDate = (value) => {
      if (!value || value === '') return null;
      if (typeof value === 'number') {
        const date = new Date((value - 25569) * 86400000);
        return isNaN(date.getTime()) ? null : date;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed.includes('/')) {
          const parts = trimmed.split('/');
          if (parts.length === 3) {
            const date = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
            return isNaN(date.getTime()) ? null : date;
          }
        }
        if (trimmed.includes('-')) {
          const date = new Date(trimmed);
          return isNaN(date.getTime()) ? null : date;
        }
      }
      return null;
    };

    const rowsToProcess = data.slice(1); // من الأعلى للأسفل

    for (let i = 0; i < rowsToProcess.length; i++) {
      const row = rowsToProcess[i];
      if (!row || row.length === 0 || row.every(cell => cell == null || String(cell).trim() === '')) continue;

      try {
        const equipmentData = {
          equipmentName: row[0] || `معدة ${i + 1}`,
          location: row[1] || '',
          deviceType: row[2] || 'GT06N',
          simType: row[3] || '',
          simNumber: row[4] || '',
          simSerial: row[5] || '',
          deviceSerial: row[6] || '',
          packageRenewalDate: parseExcelDate(row[7]),
          subscriptionRenewalDate: parseExcelDate(row[8]),
          notes: row[9] || '',
          createdBy: req.user.id
        };

        if (!equipmentData.equipmentName || equipmentData.equipmentName.trim() === '') {
          errors.push({ row: i + 2, error: 'اسم المعدة مطلوب' });
          continue;
        }

        const equipment = new CompanyEquipment(equipmentData);
        await equipment.save();
        savedRecords.push(equipment);
      } catch (error) {
        console.error(`Error in row ${i + 2}:`, error.message);
        errors.push({ row: i + 2, error: error.message });
      }
    }

    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: `✅ تم رفع ${savedRecords.length} سجل بنجاح`,
      saved: savedRecords.length,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    if (filePath && fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch(e) {}
    }
    console.error('Upload Excel Error:', error);
    res.status(500).json({ success: false, message: 'خطأ في معالجة الملف: ' + error.message });
  }
});

router.get('/test', (req, res) => {
  res.json({ success: true, message: 'API is working!' });
});

module.exports = router;