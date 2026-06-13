// backend/index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

// Load Environment Variables
const envPath = path.join(__dirname, '.env');
dotenv.config({ path: envPath });

const app = express();

// CORS Configuration
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  credentials: true
}));

app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.status(204).end();
});

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads/trips', express.static(path.join(__dirname, 'uploads/trips')));

// Auth Middleware
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/auth/verify'];

    if (publicPaths.includes(req.path)) {
      return next();
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'غير مصرح به - يرجى تسجيل الدخول' });
    }

    const token = authHeader.split(' ')[1];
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
      return res.status(401).json({ success: false, message: 'مستخدم غير موجود' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('❌ Auth error:', err.message);
    return res.status(401).json({ success: false, message: 'توكن غير صالح' });
  }
};

// Routes
app.use('/api/auth', require('./routes/auth'));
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
app.use('/api/station-execution', authMiddleware, require('./routes/stationExecution'));
app.use('/api/trib-movement', authMiddleware, require('./routes/tribMovementRoutes'));

// ========== IMPORTANT: Add pour-locations route ==========
app.use('/api/trib-movement/pour-locations', authMiddleware, require('./routes/pourLocationRoutes'));
// =========================================================

app.use('/api/notifications', authMiddleware, require('./routes/notifications'));

// ========== ADD PRODUCTION REPORT ROUTE ==========
app.use('/api/production-report', authMiddleware, require('./routes/productionReportRoutes'));
// =================================================

// Test route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '✅ NileMix Backend is running successfully!',
    port: process.env.PORT || 5000,
    mongoStatus: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', requestedUrl: req.originalUrl });
});

// Create Admin User
const createAdminIfNotExists = async () => {
  try {
    const User = require('./models/User');
    const bcrypt = require('bcryptjs');

    const adminEmail = 'admin@nilemix.com';
    const adminPassword = '01230784495';

    let existingAdmin = await User.findOne({ email: adminEmail });

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    if (existingAdmin) {
      await User.updateOne(
        { _id: existingAdmin._id },
        {
          $set: {
            password: hashedPassword,
            name: 'مدير النظام',
            role: 'admin',
            isActive: true,
            updatedAt: new Date()
          }
        }
      );
      console.log('✅ Admin user password updated');
    } else {
      const admin = new User({
        email: adminEmail,
        password: hashedPassword,
        name: 'مدير النظام',
        role: 'admin',
        isActive: true
      });
      await admin.save();
      console.log('✅ Admin user created');
    }
  } catch (err) {
    console.error('❌ Error creating admin user:', err.message);
  }
};

// MongoDB Connection
if (!process.env.MONGO_URI) {
  console.error('❌ MONGO_URI missing in .env file');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB Connected');
    await createAdminIfNotExists();
  })
  .catch(err => console.error('❌ MongoDB Error:', err.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log('=======================================');
  console.log('🚀 NileMix Backend Started');
  console.log(`🌐 Port: ${PORT}`);
  console.log('=======================================');
});

module.exports = app;
