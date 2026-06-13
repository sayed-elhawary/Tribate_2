// backend/utils/imageHelper.js
const fs = require('fs');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '../uploads/trips');

// تأكد من وجود المجلد
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// حفظ الصورة من base64 إلى ملف
const saveImageToFile = async (base64Data, tripId, voucherNumber) => {
  if (!base64Data) return null;
  
  // إذا كانت البيانات قديمة (تحتوي على http أو /uploads) نرجعها كما هي
  if (base64Data.startsWith('http') || base64Data.startsWith('/uploads')) {
    return base64Data;
  }
  
  // استخراج نوع الصورة والبيانات
  const matches = base64Data.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
  if (!matches) return null;
  
  const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1];
  const base64Content = matches[2];
  
  // إنشاء اسم فريد للملف
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const filename = `${tripId}_${voucherNumber}_${timestamp}_${random}.${extension}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  
  // حفظ الملف
  const buffer = Buffer.from(base64Content, 'base64');
  fs.writeFileSync(filepath, buffer);
  
  // إرجاع المسار النسبي للوصول
  return `/uploads/trips/${filename}`;
};

// حذف ملف الصورة إذا كان موجوداً
const deleteImageFile = async (imagePath) => {
  if (!imagePath) return false;
  
  // لا نحذف الصور القديمة (base64 أو URLs خارجية)
  if (imagePath.startsWith('data:') || imagePath.startsWith('http')) {
    return false;
  }
  
  // استخراج اسم الملف من المسار
  const filename = path.basename(imagePath);
  const filepath = path.join(UPLOAD_DIR, filename);
  
  try {
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
      return true;
    }
  } catch (err) {
    console.error('Error deleting image file:', err);
  }
  return false;
};

// التحقق مما إذا كانت الصورة مخزنة في ملف
const isStoredInFile = (imagePath) => {
  return imagePath && !imagePath.startsWith('data:') && !imagePath.startsWith('http');
};

// الحصول على مسار الصورة الكامل
const getImageFullPath = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('data:') || imagePath.startsWith('http')) {
    return imagePath;
  }
  return imagePath;
};

module.exports = {
  saveImageToFile,
  deleteImageFile,
  isStoredInFile,
  getImageFullPath,
  UPLOAD_DIR
};
