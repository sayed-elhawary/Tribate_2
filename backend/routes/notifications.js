// backend/routes/notifications.js
const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const Trip = require('../models/Trip');

// GET /api/notifications - جلب إشعارات المستخدم
router.get('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;
    
    let query = {
      $or: [
        { targetUserId: userId },
        { targetRole: userRole },
        { targetRole: 'all' }
      ]
    };
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('reviewedBy', 'name email')
      .populate('relatedTripId', 'loadMeters pourLocation truckCode');
    
    const unreadCount = await Notification.countDocuments({
      ...query,
      isRead: false
    });
    
    res.json({ 
      success: true, 
      data: notifications,
      unreadCount 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/notifications/mark-read/:id - تحديد إشعار كمقروء
router.post('/mark-read/:id', async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
    }
    
    // التحقق من أن المستخدم لم يقرأه من قبل
    const alreadyRead = notification.readBy.some(
      r => r.userId.toString() === req.user._id.toString()
    );
    
    if (!alreadyRead) {
      notification.readBy.push({ userId: req.user._id });
      notification.isRead = true;
      await notification.save();
    }
    
    res.json({ success: true, message: 'تم تحديد الإشعار كمقروء' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/notifications/mark-all-read - تحديد كل الإشعارات كمقروءة
router.post('/mark-all-read', async (req, res) => {
  try {
    await Notification.updateMany(
      { 
        $or: [
          { targetUserId: req.user._id },
          { targetRole: req.user.role },
          { targetRole: 'all' }
        ],
        'readBy.userId': { $ne: req.user._id }
      },
      { 
        $push: { readBy: { userId: req.user._id, readAt: new Date() } },
        isRead: true 
      }
    );
    
    res.json({ success: true, message: 'تم تحديد كل الإشعارات كمقروءة' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/notifications/review-trip/:tripId - مراجعة التربة (لـ GPS)
router.post('/review-trip/:tripId', async (req, res) => {
  try {
    const { tripId } = req.params;
    const { notes } = req.body;
    
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'التربة غير موجودة' });
    }
    
    // تحديث التربة
    trip.status = 'reviewed';
    trip.reviewedBy = req.user._id;
    trip.reviewedAt = new Date();
    trip.reviewNotes = notes;
    await trip.save();
    
    // إنشاء إشعار للمدمن
    const adminNotification = new Notification({
      title: '✅ تم مراجعة تربة',
      message: `قام ${req.user.name} بمراجعة تربة رقم ${trip.truckCode} - كمية ${trip.loadMeters} م³`,
      type: 'trip_reviewed',
      targetRole: 'admin',
      relatedTripId: trip._id,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
      reviewNotes: notes,
      priority: 'high'
    });
    await adminNotification.save();
    
    res.json({ 
      success: true, 
      message: 'تم تسجيل المراجعة بنجاح',
      notification: adminNotification
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;