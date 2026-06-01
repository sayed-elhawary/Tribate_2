// backend/index.js - الملف الكامل والشغال
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

// ====================== Load Environment Variables ======================
const envPath = path.join(__dirname, '.env');
console.log('🔄 Loading .env file from:', envPath);
console.log('📁 .env file exists?', fs.existsSync(envPath));
dotenv.config({ path: envPath });
console.log('🔑 MONGO_URI loaded:', process.env.MONGO_URI ? '✅ Found' : '❌ UNDEFINED!');
console.log('🔑 JWT_SECRET loaded:', process.env.JWT_SECRET ? '✅ Found' : '⚠️ Using default secret');

// ====================== Express App ======================
const app = express();

// ====================== CORS Configuration ======================
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  credentials: true,
  optionsSuccessStatus: 204
}));

// معالجة طلبات Preflight (OPTIONS)
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.status(204).end();
});

// ====================== Middleware ======================
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ====================== Auth Middleware ======================
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
   
    // إذا كان المسار عام، لا تحتاج مصادقة
    const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/auth/verify'];
    if (publicPaths.includes(req.path)) {
      return next();
    }
   
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log(`❌ No Authorization header for: ${req.method} ${req.originalUrl}`);
      return res.status(401).json({ 
        success: false, 
        message: 'غير مصرح به - يرجى تسجيل الدخول' 
      });
    }
   
    const token = authHeader.split(' ')[1];
    console.log(`🔑 Token received for: ${req.method} ${req.originalUrl}`);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
   
    const User = require('./models/User');
    let user = await User.findById(decoded.id || decoded.userId)
      .populate('stationId', 'name')
      .select('-password');
   
    if (!user && decoded.email) {
      user = await User.findOne({ email: decoded.email })
        .populate('stationId', 'name')
        .select('-password');
    }
   
    if (!user) {
      console.log(`❌ User not found for token: ${decoded.id || decoded.email}`);
      return res.status(401).json({ success: false, message: 'مستخدم غير موجود' });
    }
   
    req.user = user;
    console.log(`✅ Auth successful - User: ${user.email} | Role: ${user.role}`);
    next();
  } catch (err) {
    console.error('❌ Auth error:', err.message);
    return res.status(401).json({ success: false, message: 'توكن غير صالح' });
  }
};

// ====================== Routes (بدون مصادقة للمسارات العامة) ======================
app.use('/api/auth', require('./routes/auth'));

// ====================== Routes (مع مصادقة لجميع المسارات الأخرى) ======================
app.use('/api/cameras', authMiddleware, require('./routes/cameras'));
app.use('/api/violations', authMiddleware, require('./routes/violations'));
app.use('/api/client-data', authMiddleware, require('./routes/clientData'));
app.use('/api/equipment-sims', authMiddleware, require('./routes/equipment'));
app.use('/api/documents', authMiddleware, require('./routes/documents'));
app.use('/api/housing', authMiddleware, require('./routes/housing'));
app.use('/api/security-staff', authMiddleware, require('./routes/securityStaff'));
app.use('/api/gps-stock', authMiddleware, require('./routes/gpsStock'));
app.use('/api/pr-accounts', authMiddleware, require('./routes/prAccounts'));
app.use('/api/company-equipment', authMiddleware, require('./routes/companyEquipment'));
app.use('/api/employees', authMiddleware, require('./routes/employees'));
app.use('/api/maintenance-reports', authMiddleware, require('./routes/maintenanceReports'));
app.use('/api/driver-followup', authMiddleware, require('./routes/driverFollowUp'));

// Station Execution Route with extra logging
console.log("📌 Mounting /api/station-execution route...");
app.use('/api/station-execution', authMiddleware, (req, res, next) => {
  console.log(`→ Station Execution Request: ${req.method} ${req.originalUrl}`);
  console.log(`→ User: ${req.user ? req.user.email : 'No user'}`);
  next();
}, require('./routes/stationExecution'));

app.use('/api/trib-movement', authMiddleware, require('./routes/tribMovementRoutes'));
app.use('/api/notifications', authMiddleware, require('./routes/notifications'));

// ====================== Test Route ======================
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '✅ NileMix Backend is running successfully!',
    port: process.env.PORT || 5000,
    mongoStatus: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    time: new Date().toISOString()
  });
});

// ====================== 404 Handler ======================
app.use((req, res) => {
  console.log(`❌ Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    requestedUrl: req.originalUrl
  });
});

// ====================== Create Admin User If Not Exists ======================
const createAdminIfNotExists = async () => {
  try {
    const User = require('./models/User');
    const bcrypt = require('bcryptjs');
   
    const adminEmail = 'admin@nilemix.com';
    const adminId = '69e8a53974875d363282827e';
   
    let existingAdmin = await User.findById(adminId);
   
    if (!existingAdmin) {
      existingAdmin = await User.findOne({ email: adminEmail });
    }
   
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const admin = new User({
        _id: adminId,
        email: adminEmail,
        password: hashedPassword,
        name: 'مدير النظام',
        role: 'admin',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      await admin.save();
      console.log('========================================');
      console.log('✅ Admin user created successfully!');
      console.log('========================================');
      console.log(' Email: admin@nilemix.com');
      console.log(' Password: admin123');
      console.log(' Role: admin');
      console.log('========================================');
    } else {
      console.log('✅ Admin user already exists:', existingAdmin.email);
    }
  } catch (err) {
    console.error('❌ Error creating admin user:', err.message);
  }
};

// ====================== Ensure Stations Exist ======================
const ensureStationsExist = async () => {
  try {
    const Station = require('./models/Station');
   
    const stationsCount = await Station.countDocuments();
    if (stationsCount === 0) {
      console.log('📝 No stations found, creating default station...');
     
      const defaultStation = new Station({
        name: 'المحطة الرئيسية',
        code: 'ST001',
        address: 'الموقع الرئيسي',
        isActive: true
      });
     
      await defaultStation.save();
      console.log('✅ Default station created:', defaultStation.name);
    } else {
      console.log(`✅ ${stationsCount} stations already exist`);
    }
  } catch (err) {
    console.error('❌ Error ensuring stations:', err.message);
  }
};

// ====================== MongoDB Connection ======================
if (!process.env.MONGO_URI) {
  console.error('❌ CRITICAL ERROR: MONGO_URI is missing in .env file!');
  process.exit(1);
} else {
  console.log('🔄 Attempting to connect to MongoDB...');
  mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  })
    .then(async () => {
      console.log('✅ MongoDB Connected Successfully');
      await createAdminIfNotExists();
      await ensureStationsExist();
    })
    .catch(err => {
      console.error('❌ MongoDB Connection Error:', err.message);
      console.log('⚠️ Server will continue without database connection');
    });
}

// ====================== Start Server ======================
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log('=======================================');
  console.log('🚀 NileMix Backend Started Successfully');
  console.log('=======================================');
  console.log(`🌐 Port : ${PORT}`);
  console.log(`🌐 Local URL : http://localhost:${PORT}`);
  console.log(`🌐 Network URL : http://192.168.1.172:${PORT}`);
  console.log('✅ Ready for Frontend');
  console.log('=======================================');
});

module.exports = app;