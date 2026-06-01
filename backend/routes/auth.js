// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const Client = require('../models/Client');
const Employee = require('../models/Employee');
const Camera = require('../models/Camera');
const Station = require('../models/Station');
const TribEmployee = require('../models/TribEmployee');

const router = express.Router();

// ====================== MIDDLEWARE ======================
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'غير مصرح به - لا يوجد توكن' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
    
    // البحث عن المستخدم بالـ ID أو البريد
    let user = await User.findById(decoded.id || decoded.userId)
      .populate('stationId', 'name')
      .select('-password');
    
    if (!user && decoded.email) {
      user = await User.findOne({ email: decoded.email })
        .populate('stationId', 'name')
        .select('-password');
    }
    
    if (!user && decoded.email) {
      const tribEmployee = await TribEmployee.findOne({ email: decoded.email })
        .populate('stationId', 'name');
      if (tribEmployee) {
        user = {
          _id: tribEmployee._id,
          email: tribEmployee.email,
          name: tribEmployee.name,
          role: tribEmployee.role || 'employee',
          stationId: tribEmployee.stationId,
          code: tribEmployee.code,
          isTribEmployee: true
        };
      }
    }
    
    if (!user) {
      console.log('❌ User not found for token:', decoded);
      return res.status(401).json({ message: 'مستخدم غير موجود - يرجى تسجيل الدخول مرة أخرى' });
    }
    
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'توكن غير صالح' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'انتهت صلاحية التوكن' });
    }
    return res.status(401).json({ message: 'خطأ في المصادقة' });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `غير مصرح لك بهذه العملية. الدور المطلوب: ${roles.join(' أو ')}، دورك الحالي: ${req.user.role}` 
      });
    }
    next();
  };
};

// ====================== LOGIN ROUTE ======================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('🔐 Login attempt for email:', email);
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'البريد الإلكتروني وكلمة المرور مطلوبان'
      });
    }

    let user = await User.findOne({ email }).populate('stationId', 'name');
    
    if (!user) {
      const tribEmployee = await TribEmployee.findOne({ email }).populate('stationId', 'name');
      if (tribEmployee && tribEmployee.password) {
        const isMatch = await bcrypt.compare(password, tribEmployee.password);
        if (isMatch) {
          user = {
            _id: tribEmployee._id,
            email: tribEmployee.email,
            name: tribEmployee.name,
            role: tribEmployee.role || 'employee',
            stationId: tribEmployee.stationId,
            code: tribEmployee.code,
            password: tribEmployee.password
          };
        }
      }
    }
    
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }
    
    let isPasswordValid = false;
    if (user.password) {
      isPasswordValid = await bcrypt.compare(password, user.password);
    }
    
    if (!isPasswordValid) {
      console.log('❌ Invalid password for:', email);
      return res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }
    
    const token = jwt.sign(
      { 
        id: user._id,
        userId: user._id,
        email: user.email,
        role: user.role 
      },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '7d' }
    );
    
    if (user._id && mongoose.Types.ObjectId.isValid(user._id)) {
      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
    }
    
    console.log('✅ Login successful for:', email, 'Role:', user.role);
    
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        stationId: user.stationId?._id || user.stationId,
        stationName: user.stationId?.name || null,
        code: user.code || user.email
      },
      message: 'تم تسجيل الدخول بنجاح'
    });
    
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      success: false,
      message: 'خطأ في السيرفر: ' + err.message
    });
  }
});

// ====================== REGISTER ROUTE (لإضافة موظفين جدد) ======================
// هذا الـ Route مخصص للأدمن ومشرف GPS فقط
router.post('/register', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const { email, name, password, role, stationId, code } = req.body;
    
    console.log('📝 Register attempt by:', req.user.email, 'Role:', req.user.role);
    console.log('📦 New user data:', { email, name, role, stationId });
    
    // التحقق من المدخلات
    if (!email) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مطلوب' });
    }
    if (!name) {
      return res.status(400).json({ success: false, message: 'الاسم مطلوب' });
    }
    if (!password) {
      return res.status(400).json({ success: false, message: 'كلمة المرور مطلوبة' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    }
    
    // التحقق من وجود المحطة إذا كانت مطلوبة
    let station = null;
    if (stationId) {
      station = await Station.findById(stationId);
      if (!station) {
        return res.status(404).json({ success: false, message: 'المحطة غير موجودة' });
      }
    }
    
    // التحقق من وجود المستخدم
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'البريد الإلكتروني مستخدم بالفعل' });
    }
    
    // تشفير كلمة المرور
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // إنشاء المستخدم الجديد
    const newUser = new User({
      email: email.toLowerCase().trim(),
      name: name.trim(),
      password: hashedPassword,
      role: role || 'employee',
      stationId: stationId || null,
      code: code || email.split('@')[0],
      isActive: true
    });
    
    const saved = await newUser.save();
    console.log('✅ User created successfully:', saved._id, saved.email);
    
    // أيضاً إنشاء في TribEmployee للتكامل
    if (stationId && station) {
      const tribEmployee = new TribEmployee({
        code: saved.code,
        name: saved.name,
        email: saved.email,
        password: hashedPassword,
        stationId: stationId,
        stationName: station.name,
        role: saved.role,
        createdBy: req.user._id,
        userId: saved._id
      });
      await tribEmployee.save();
      console.log('✅ TribEmployee created successfully');
    }
    
    res.status(201).json({
      success: true,
      data: {
        _id: saved._id,
        email: saved.email,
        name: saved.name,
        code: saved.code,
        stationId: saved.stationId,
        stationName: station?.name || null,
        role: saved.role,
        createdAt: saved.createdAt
      },
      message: 'تم إنشاء المستخدم بنجاح'
    });
    
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({
      success: false,
      message: 'خطأ في السيرفر: ' + err.message
    });
  }
});

// ====================== VERIFY TOKEN ROUTE ======================
router.get('/verify', authMiddleware, async (req, res) => {
  try {
    res.json({ 
      valid: true, 
      user: {
        id: req.user._id,
        email: req.user.email,
        name: req.user.name,
        role: req.user.role,
        stationId: req.user.stationId
      }
    });
  } catch (err) {
    res.status(401).json({ valid: false });
  }
});

// ====================== CAMERA ROUTES ======================
router.get('/cameras', authMiddleware, async (req, res) => {
  try {
    const cameras = await Camera.find().sort({ createdAt: -1 });
    res.json(cameras);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب بيانات الكاميرات'
    });
  }
});

router.post('/cameras', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const newCamera = new Camera(req.body);
    await newCamera.save();
  
    res.status(201).json({
      message: 'تم الإضافة بنجاح',
      camera: newCamera
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الإضافة'
    });
  }
});

router.put('/cameras/:id', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const updated = await Camera.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({
        message: 'الكاميرا غير موجودة'
      });
    }
    res.json({
      message: 'تم التعديل بنجاح',
      camera: updated
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء التعديل'
    });
  }
});

router.delete('/cameras/:id', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const deleted = await Camera.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        message: 'الكاميرا غير موجودة'
      });
    }
    res.json({
      message: 'تم الحذف بنجاح'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الحذف'
    });
  }
});

// ====================== CLIENT ROUTES ======================
router.post('/clients', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const { clientName } = req.body;
    if (!clientName || clientName.trim() === '') {
      return res.status(400).json({
        message: 'اسم العميل مطلوب'
      });
    }
    const newClient = new Client({
      clientName: clientName.trim()
    });
    await newClient.save();
    res.status(201).json({
      message: 'تم حفظ بيانات العميل بنجاح',
      client: newClient
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء حفظ بيانات العميل'
    });
  }
});

router.get('/clients', authMiddleware, async (req, res) => {
  try {
    const clients = await Client.find().sort({ createdAt: -1 });
    res.json(clients);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب بيانات العملاء'
    });
  }
});

// ====================== EMPLOYEES ROUTES ======================

// جلب جميع الموظفين
router.get('/employees', authMiddleware, async (req, res) => {
  try {
    const { employeeCode, stationId } = req.query;
    
    let query = {};
    if (employeeCode && employeeCode.trim() !== '') {
      query.code = employeeCode.trim();
    }
    if (stationId && stationId.trim() !== '') {
      query.stationId = stationId;
    }
    
    let employees = await TribEmployee.find(query)
      .populate('stationId', 'name')
      .sort({ createdAt: -1 });
    
    const formattedEmployees = employees.map(emp => ({
      _id: emp._id,
      employeeCode: emp.code,
      employeeName: emp.name,
      email: emp.email,
      stationId: emp.stationId?._id || emp.stationId,
      stationName: emp.stationId?.name || 'غير محدد',
      role: emp.role || 'employee',
      isActive: emp.isActive !== false,
      createdAt: emp.createdAt
    }));
    
    res.json(formattedEmployees);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب بيانات الموظفين'
    });
  }
});

// إضافة موظف واحد (بديل للـ register)
router.post('/employees', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const { employeeCode, employeeName, email, password, stationId, role } = req.body;
    
    console.log('📝 Adding employee by:', req.user.email);
    
    if (!employeeName) {
      return res.status(400).json({ message: 'اسم الموظف مطلوب' });
    }
    
    if (!stationId) {
      return res.status(400).json({ message: 'المحطة مطلوبة للموظف' });
    }
    
    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'المحطة غير موجودة' });
    }
    
    if (employeeCode) {
      const existingCode = await TribEmployee.findOne({ code: employeeCode });
      if (existingCode) {
        return res.status(409).json({ message: 'كود الموظف موجود مسبقاً' });
      }
    }
    
    if (email) {
      const existingEmail = await TribEmployee.findOne({ email });
      if (existingEmail) {
        return res.status(409).json({ message: 'البريد الإلكتروني موجود مسبقاً' });
      }
    }
    
    let hashedPassword = null;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }
    
    const newEmployee = new TribEmployee({
      code: employeeCode || email,
      name: employeeName,
      email: email,
      password: hashedPassword,
      stationId: stationId,
      stationName: station.name,
      role: role || 'employee',
      createdBy: req.user._id
    });
    
    await newEmployee.save();
    
    // أيضاً إنشاء مستخدم في جدول Users
    if (email && password) {
      try {
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
          const newUser = new User({
            email: email.toLowerCase(),
            password: hashedPassword,
            name: employeeName,
            role: role || 'employee',
            stationId: stationId,
            code: employeeCode
          });
          await newUser.save();
          console.log('✅ User created in Users collection');
        }
      } catch (err) {
        console.error('Error creating User:', err);
      }
    }
    
    res.status(201).json({
      message: 'تم إضافة الموظف بنجاح',
      employee: {
        _id: newEmployee._id,
        employeeCode: newEmployee.code,
        employeeName: newEmployee.name,
        email: newEmployee.email,
        stationId: newEmployee.stationId,
        stationName: station.name,
        role: newEmployee.role
      }
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء إضافة الموظف' });
  }
});

// حذف موظف
router.delete('/employees/:id', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const deleted = await TribEmployee.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }
    
    if (deleted.email) {
      await User.findOneAndDelete({ email: deleted.email });
    }
    
    res.json({ message: 'تم حذف الموظف بنجاح' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء حذف الموظف' });
  }
});

// تعديل موظف
router.put('/employees/:id', authMiddleware, requireRole(['admin', 'gps']), async (req, res) => {
  try {
    const { employeeCode, employeeName, email, password, stationId, role, isActive } = req.body;
    
    const employee = await TribEmployee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }
    
    if (employeeCode && employeeCode !== employee.code) {
      const existing = await TribEmployee.findOne({ code: employeeCode });
      if (existing) {
        return res.status(409).json({ message: 'كود الموظف موجود مسبقاً' });
      }
      employee.code = employeeCode;
    }
    
    if (email && email !== employee.email) {
      const existing = await TribEmployee.findOne({ email });
      if (existing) {
        return res.status(409).json({ message: 'البريد الإلكتروني موجود مسبقاً' });
      }
      employee.email = email;
    }
    
    if (employeeName) employee.name = employeeName;
    if (password) employee.password = await bcrypt.hash(password, 10);
    if (role) employee.role = role;
    if (isActive !== undefined) employee.isActive = isActive;
    
    if (stationId) {
      const station = await Station.findById(stationId);
      if (station) {
        employee.stationId = stationId;
        employee.stationName = station.name;
      }
    }
    
    employee.updatedBy = req.user._id;
    await employee.save();
    
    if (employee.email) {
      await User.findOneAndUpdate(
        { email: employee.email },
        {
          name: employee.name,
          role: employee.role,
          stationId: employee.stationId,
          code: employee.code,
          ...(password && { password: await bcrypt.hash(password, 10) })
        }
      );
    }
    
    res.json({ message: 'تم تعديل الموظف بنجاح', employee });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء تعديل الموظف' });
  }
});

module.exports = router;