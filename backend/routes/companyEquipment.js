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
// رفع ملف Excel لمعدات الشركة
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

    // دالة تحويل التاريخ من Excel
    const parseExcelDate = (value) => {
      if (!value || value === '') return null;
      if (typeof value === 'number') {
        const date = new Date((value - 25569) * 86400000);
        return isNaN(date.getTime()) ? null : date;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        // تنسيق DD/MM/YYYY
        if (trimmed.includes('/')) {
          const parts = trimmed.split('/');
          if (parts.length === 3) {
            const date = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
            return isNaN(date.getTime()) ? null : date;
          }
        }
        // تنسيق YYYY-MM-DD
        if (trimmed.includes('-')) {
          const date = new Date(trimmed);
          return isNaN(date.getTime()) ? null : date;
        }
      }
      return null;
    };

    // تخطي الصف الأول (الرؤوس) - حسب ملف الـ Excel المرفق
    // الأعمدة: [0]م, [1]نوع السيارة, [2]كود السياره, [3]رقم سيارة, [4]رقم الموتور, 
    // [5]رقم الشاسيه, [6]تاريخ انتهاء الترخيص, [7]تاريخ الشراء, [8]تاريخ انتهاء الضريبة,
    // [9]نهاية وثيقة التامين, [10]جهة التامين, [11]رخصة تصريح, [12]ملاحظات
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0 || row.every(cell => cell == null || String(cell).trim() === '')) continue;

      try {
        // بناء كائن المعدة حسب نموذج CompanyEquipment
        const equipmentData = {
          vehicleType: row[1] ? String(row[1]).trim() : 'خلاط خرسانة',
          carCode: row[2] ? String(row[2]).trim() : '',
          carNumber: row[3] ? String(row[3]).trim() : '',
          engineNumber: row[4] ? String(row[4]).trim() : '',
          chassisNumber: row[5] ? String(row[5]).trim() : '',
          licenseExpiryDate: parseExcelDate(row[6]),
          purchaseDate: parseExcelDate(row[7]),
          taxExpiryDate: parseExcelDate(row[8]),
          insuranceExpiryDate: parseExcelDate(row[9]),
          insuranceCompany: row[10] ? String(row[10]).trim() : '',
          permitLicense: row[11] ? String(row[11]).trim() : '',
          notes: row[12] ? String(row[12]).trim() : '',
          createdBy: req.user.id,
          serialNumber: ''  // قيمة افتراضية
        };

        // التحقق من وجود كود السيارة (حقل مطلوب)
        if (!equipmentData.carCode) {
          errors.push({ row: i + 1, error: 'كود السيارة مطلوب' });
          continue;
        }

        // التحقق من عدم وجود كود مكرر
        const existing = await CompanyEquipment.findOne({ carCode: equipmentData.carCode });
        if (existing) {
          errors.push({ row: i + 1, error: `كود السيارة "${equipmentData.carCode}" موجود مسبقاً` });
          continue;
        }

        const equipment = new CompanyEquipment(equipmentData);
        await equipment.save();
        savedRecords.push(equipment);
      } catch (error) {
        console.error(`Error in row ${i + 1}:`, error.message);
        errors.push({ row: i + 1, error: error.message });
      }
    }

    // حذف الملف المؤقت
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
