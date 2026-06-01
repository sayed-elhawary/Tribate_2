// routes/clientData.js
const express = require('express');
const Employee = require('../models/Employee');
const router = express.Router();

// ====================== جلب جميع الموظفين ======================
router.get('/employees', async (req, res) => {
  try {
    const { employeeCode, search } = req.query;
    
    let query = {};

    // فلترة حسب كود الموظف إذا تم إرساله
    if (employeeCode && employeeCode.trim() !== '') {
      query.employeeCode = employeeCode.trim();
    }

    // بحث عام (كود أو اسم)
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i'); // i = case insensitive
      query.$or = [
        { employeeCode: searchRegex },
        { employeeName: searchRegex }
      ];
    }

    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .lean(); // لتحسين الأداء

    res.json(employees);
  } catch (err) {
    console.error('Error fetching employees:', err);
    res.status(500).json({ 
      message: 'حدث خطأ أثناء جلب بيانات الموظفين',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// ====================== إضافة موظف واحد يدويًا ======================
router.post('/employees', async (req, res) => {
  try {
    const { employeeCode, employeeName } = req.body;

    // التحقق من وجود البيانات المطلوبة
    if (!employeeCode || !employeeName) {
      return res.status(400).json({ 
        message: 'يجب إدخال كود الموظف واسم الموظف' 
      });
    }

    const trimmedCode = String(employeeCode).trim();
    const trimmedName = String(employeeName).trim();

    if (trimmedCode === '' || trimmedName === '') {
      return res.status(400).json({ 
        message: 'كود الموظف واسم الموظف لا يمكن أن يكونا فارغين' 
      });
    }

    // التحقق من عدم تكرار الكود
    const existingEmployee = await Employee.findOne({ 
      employeeCode: trimmedCode 
    });

    if (existingEmployee) {
      return res.status(409).json({ 
        message: `الكود ${trimmedCode} موجود مسبقاً. يرجى استخدام كود مختلف.` 
      });
    }

    // إنشاء الموظف الجديد
    const newEmployee = new Employee({
      employeeCode: trimmedCode,
      employeeName: trimmedName,
      // يمكنك إضافة حقول أخرى في المستقبل مثل insuranceNumber, department, etc.
    });

    await newEmployee.save();

    res.status(201).json({
      message: 'تم إضافة الموظف بنجاح',
      employee: newEmployee
    });

  } catch (err) {
    console.error('Error adding employee:', err);
    res.status(500).json({ 
      message: 'حدث خطأ أثناء إضافة الموظف',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// ====================== رفع موظفين دفعة واحدة (Bulk) ======================
router.post('/bulk', async (req, res) => {
  try {
    const { employees } = req.body;

    if (!employees || !Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({ 
        message: 'يجب إرسال مصفوفة موظفين غير فارغة' 
      });
    }

    // تنظيف البيانات قبل الحفظ
    const cleanedEmployees = employees.map(emp => ({
      employeeCode: String(emp.employeeCode || '').trim(),
      employeeName: String(emp.employeeName || '').trim(),
    })).filter(emp => emp.employeeCode && emp.employeeName);

    if (cleanedEmployees.length === 0) {
      return res.status(400).json({ 
        message: 'لا توجد بيانات صالحة للحفظ' 
      });
    }

    // استخدام insertMany مع تجاهل التكرارات (إذا وجد خطأ في واحد يستمر في الباقي)
    const result = await Employee.insertMany(cleanedEmployees, { 
      ordered: false 
    });

    res.status(201).json({
      message: `تم حفظ ${result.length} موظف بنجاح`,
      count: result.length,
      insertedCount: result.length
    });

  } catch (err) {
    console.error('Error in bulk upload:', err);
    
    // التعامل مع أخطاء التكرار (Duplicate key error)
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'يوجد كود موظف مكرر في الملف. يرجى التأكد من أن جميع الأكواد فريدة.'
      });
    }

    res.status(500).json({ 
      message: 'حدث خطأ أثناء حفظ بيانات الموظفين' 
    });
  }
});

// ====================== حذف جميع الموظفين ======================
router.delete('/employees', async (req, res) => {
  try {
    const result = await Employee.deleteMany({});

    res.json({
      message: 'تم حذف جميع بيانات الموظفين بنجاح',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error('Error deleting all employees:', err);
    res.status(500).json({ 
      message: 'حدث خطأ أثناء حذف البيانات' 
    });
  }
});




// ====================== جلب موظف واحد بواسطة الكود ======================
router.get('/employees/by-code/:code', async (req, res) => {
  try {
    const { code } = req.params;
    
    if (!code || code.trim() === '') {
      return res.status(400).json({ 
        message: 'كود الموظف مطلوب' 
      });
    }
    
    const employee = await Employee.findOne({ 
      employeeCode: code.trim() 
    }).lean();
    
    if (!employee) {
      return res.status(404).json({ 
        message: 'الموظف غير موجود',
        employeeCode: code
      });
    }
    
    res.json(employee);
  } catch (err) {
    console.error('Error fetching employee by code:', err);
    res.status(500).json({ 
      message: 'حدث خطأ أثناء جلب بيانات الموظف',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// ====================== جلب موظفين مع إمكانية البحث ======================
router.get('/employees/search', async (req, res) => {
  try {
    const { q, employeeCode } = req.query;
    
    let query = {};
    
    if (employeeCode && employeeCode.trim() !== '') {
      query.employeeCode = employeeCode.trim();
    } else if (q && q.trim() !== '') {
      const searchRegex = new RegExp(q.trim(), 'i');
      query.$or = [
        { employeeCode: searchRegex },
        { employeeName: searchRegex }
      ];
    }
    
    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    
    res.json(employees);
  } catch (err) {
    console.error('Error searching employees:', err);
    res.status(500).json({ 
      message: 'حدث خطأ أثناء البحث عن الموظفين',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});
module.exports = router;