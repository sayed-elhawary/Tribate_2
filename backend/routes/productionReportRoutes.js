// backend/routes/productionReportRoutes.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Import Models
const Trip = require('../models/Trip');
const Station = require('../models/Station');
const PourLocation = require('../models/PourLocation');
const ProductionReport = require('../models/ProductionReport');
const User = require('../models/User');

// Helper Functions
const getEgyptTime = () => {
  const now = new Date();
  return new Date(now.getTime() + (2 * 60 * 60 * 1000));
};

const formatEgyptDate = (date) => {
  if (!date) return null;
  return new Date(date).toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
};

const formatEgyptTime = (date) => {
  if (!date) return null;
  return new Date(date).toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// ==================== PRODUCTION REPORT ROUTES ====================

/**
 * GET /api/production-report/settings
 * جلب بيانات التقرير المحفوظة لتاريخ ومحطة معينة
 */
router.get('/settings', async (req, res) => {
  try {
    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    const { stationId, date } = req.query;

    if (!stationId || !date) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة والتاريخ مطلوبان'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة غير صالح'
      });
    }

    const reportDate = new Date(date);
    reportDate.setHours(0, 0, 0, 0);

    const report = await ProductionReport.findOne({
      stationId: new mongoose.Types.ObjectId(stationId),
      reportDate: {
        $gte: reportDate,
        $lt: new Date(reportDate.getTime() + 24 * 60 * 60 * 1000)
      }
    }).populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    res.json({
      success: true,
      data: report || {
        invoiceNumber: '',
        voltage: '',
        pump: '',
        accountingNotes: ''
      }
    });

  } catch (err) {
    console.error('Error in GET /production-report/settings:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في جلب بيانات التقرير',
      error: err.message
    });
  }
});

/**
 * POST /api/production-report/settings
 * حفظ بيانات التقرير لتاريخ ومحطة معينة
 */
router.post('/settings', async (req, res) => {
  try {
    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    const { stationId, date, invoiceNumber, voltage, pump, accountingNotes } = req.body;

    if (!stationId || !date) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة والتاريخ مطلوبان'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة غير صالح'
      });
    }

    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({
        success: false,
        message: 'المحطة غير موجودة'
      });
    }

    const reportDate = new Date(date);
    reportDate.setHours(0, 0, 0, 0);

    // البحث عن تقرير موجود
    let report = await ProductionReport.findOne({
      stationId: new mongoose.Types.ObjectId(stationId),
      reportDate: {
        $gte: reportDate,
        $lt: new Date(reportDate.getTime() + 24 * 60 * 60 * 1000)
      }
    });

    if (report) {
      // تحديث التقرير الموجود
      report.invoiceNumber = invoiceNumber || '';
      report.voltage = voltage || '';
      report.pump = pump || '';
      report.accountingNotes = accountingNotes || '';
      report.updatedBy = req.user._id;
      report.updatedAt = getEgyptTime();
    } else {
      // إنشاء تقرير جديد
      report = new ProductionReport({
        stationId: new mongoose.Types.ObjectId(stationId),
        stationName: station.name,
        reportDate: reportDate,
        invoiceNumber: invoiceNumber || '',
        voltage: voltage || '',
        pump: pump || '',
        accountingNotes: accountingNotes || '',
        createdBy: req.user._id,
        updatedBy: req.user._id
      });
    }

    await report.save();

    res.json({
      success: true,
      data: {
        _id: report._id,
        stationId: report.stationId,
        stationName: report.stationName,
        reportDate: report.reportDate,
        invoiceNumber: report.invoiceNumber,
        voltage: report.voltage,
        pump: report.pump,
        accountingNotes: report.accountingNotes
      },
      message: 'تم حفظ بيانات التقرير بنجاح'
    });

  } catch (err) {
    console.error('Error in POST /production-report/settings:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في حفظ بيانات التقرير',
      error: err.message
    });
  }
});

/**
 * GET /api/production-report/daily
 * تقرير الإنتاج اليومي (التربات)
 */
router.get('/daily', async (req, res) => {
  try {
    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية. هذه الصفحة مخصصة للمشرفين فقط.'
      });
    }

    const { stationId, startDate, endDate, pourLocationId, status, showCancelled } = req.query;

    if (!stationId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة مطلوب'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(stationId)) {
      return res.status(400).json({
        success: false,
        message: 'معرف المحطة غير صالح'
      });
    }

    if (req.user.role === 'station_manager') {
      const userStationId = req.user.stationId?._id || req.user.stationId;
      if (String(userStationId) !== String(stationId)) {
        return res.status(403).json({
          success: false,
          message: 'غير مصرح لك بعرض تقارير محطة أخرى'
        });
      }
    }

    let startDateObj, endDateObj;

    if (startDate && endDate) {
      startDateObj = new Date(startDate);
      startDateObj.setHours(0, 0, 0, 0);
      endDateObj = new Date(endDate);
      endDateObj.setHours(23, 59, 59, 999);
    } else if (startDate) {
      startDateObj = new Date(startDate);
      startDateObj.setHours(0, 0, 0, 0);
      endDateObj = new Date(startDate);
      endDateObj.setHours(23, 59, 59, 999);
    } else {
      const today = new Date().toISOString().split('T')[0];
      startDateObj = new Date(today);
      startDateObj.setHours(0, 0, 0, 0);
      endDateObj = new Date(today);
      endDateObj.setHours(23, 59, 59, 999);
    }

    const egyptOffset = 2 * 60 * 60 * 1000;
    const queryStartDate = new Date(startDateObj.getTime() + egyptOffset);
    const queryEndDate = new Date(endDateObj.getTime() + egyptOffset);

    let query = {
      stationId: new mongoose.Types.ObjectId(stationId),
      createdAt: {
        $gte: queryStartDate,
        $lte: queryEndDate
      }
    };

    if (pourLocationId && mongoose.Types.ObjectId.isValid(pourLocationId)) {
      query.pourLocationId = new mongoose.Types.ObjectId(pourLocationId);
    }

    if (status && ['pending', 'reviewed'].includes(status)) {
      query.status = status;
    }

    if (showCancelled !== 'true') {
      query.isCancelled = false;
    }

    const trips = await Trip.find(query)
      .populate('stationId', 'name')
      .populate('pourLocationId', 'name address')
      .populate('reviewedBy', 'name email role')
      .populate('createdBy', 'name email')
      .populate('cancelledBy', 'name email')
      .sort({ createdAt: 1 });

    const formattedTrips = trips.map(trip => {
      const createdAtEgypt = trip.createdAt ? new Date(trip.createdAt) : null;

      return {
        _id: trip._id,
        tripNumber: trip.tripNumber,
        stationId: trip.stationId?._id || trip.stationId,
        stationName: trip.stationId?.name || trip.stationName || 'غير محدد',
        truckCode: trip.truckCode,
        mixerId: trip.mixerId,
        mixerName: trip.mixerName || '',
        driverCode: trip.driverCode || '',
        driverName: trip.driverName || '',
        employeeCode: trip.employeeCode,
        employeeName: trip.employeeName,
        loadMeters: trip.loadMeters,
        voucherNumber: trip.voucherNumber || '',
        pourLocationId: trip.pourLocationId?._id || trip.pourLocationId,
        pourLocationName: trip.pourLocationId?.name || trip.pourLocation || 'غير محدد',
        pourLocationAddress: trip.pourLocationId?.address || '',
        pourLocationDetail: trip.pourLocationDetail || '',
        createdAt: trip.createdAt,
        createdAtFormatted: formatEgyptTime(trip.createdAt),
        createdAtDate: formatEgyptDate(trip.createdAt),
        createdAtTime: createdAtEgypt ? createdAtEgypt.toLocaleTimeString('ar-EG', {
          timeZone: 'Africa/Cairo',
          hour: '2-digit',
          minute: '2-digit'
        }) : null,
        status: trip.status || 'pending',
        statusText: trip.status === 'pending' ? '⏳ قيد المراجعة' : '✅ تمت المراجعة',
        reviewedBy: trip.reviewedBy,
        reviewedByName: trip.reviewedByName || trip.reviewedBy?.name || '',
        reviewedByRole: trip.reviewedByRole || trip.reviewedBy?.role || '',
        reviewedAt: trip.reviewedAt,
        reviewedAtFormatted: formatEgyptTime(trip.reviewedAt),
        reviewNotes: trip.reviewNotes || '',
        isCancelled: trip.isCancelled || false,
        cancelledBy: trip.cancelledBy,
        cancelledByName: trip.cancelledBy?.name || '',
        cancelledAt: trip.cancelledAt,
        cancelledAtFormatted: formatEgyptTime(trip.cancelledAt),
        cancelReason: trip.cancelReason || '',
        notes: trip.notes || '',
        imageUrl: trip.imageUrl,
        imageData: trip.imageData,
        createdBy: trip.createdBy,
        createdByName: trip.createdBy?.name,
        createdByEmail: trip.createdBy?.email
      };
    });

    const activeTrips = formattedTrips.filter(trip => !trip.isCancelled);
    const cancelledTrips = formattedTrips.filter(trip => trip.isCancelled);

    const totalTrips = formattedTrips.length;
    const totalActiveTrips = activeTrips.length;
    const totalCancelledTrips = cancelledTrips.length;
    const totalCubicMeters = activeTrips.reduce((sum, trip) => sum + (parseFloat(trip.loadMeters) || 0), 0);
    const reviewedTrips = activeTrips.filter(trip => trip.status === 'reviewed').length;
    const pendingTrips = activeTrips.filter(trip => trip.status === 'pending').length;

    const tripsByHour = {};
    activeTrips.forEach(trip => {
      if (trip.createdAtTime) {
        const hour = trip.createdAtTime.split(':')[0];
        tripsByHour[hour] = (tripsByHour[hour] || 0) + 1;
      }
    });

    const tripsByDriver = {};
    activeTrips.forEach(trip => {
      const driverKey = trip.driverCode || 'بدون كود';
      if (!tripsByDriver[driverKey]) {
        tripsByDriver[driverKey] = {
          driverCode: trip.driverCode,
          driverName: trip.driverName,
          trips: 0,
          totalCubicMeters: 0
        };
      }
      tripsByDriver[driverKey].trips++;
      tripsByDriver[driverKey].totalCubicMeters += parseFloat(trip.loadMeters) || 0;
    });

    const tripsByPourLocation = {};
    activeTrips.forEach(trip => {
      const locationKey = trip.pourLocationId || 'بدون موقع';
      if (!tripsByPourLocation[locationKey]) {
        tripsByPourLocation[locationKey] = {
          locationId: trip.pourLocationId,
          locationName: trip.pourLocationName,
          trips: 0,
          totalCubicMeters: 0
        };
      }
      tripsByPourLocation[locationKey].trips++;
      tripsByPourLocation[locationKey].totalCubicMeters += parseFloat(trip.loadMeters) || 0;
    });

    const station = await Station.findById(stationId).select('name code address phone');

    // جلب بيانات التقرير المحفوظة
    const reportSettings = await ProductionReport.findOne({
      stationId: new mongoose.Types.ObjectId(stationId),
      reportDate: {
        $gte: startDateObj,
        $lt: new Date(startDateObj.getTime() + 24 * 60 * 60 * 1000)
      }
    });

    const dateRangeText = startDate && endDate && startDate !== endDate
      ? `من ${new Date(startDate).toLocaleDateString('ar-EG')} إلى ${new Date(endDate).toLocaleDateString('ar-EG')}`
      : new Date(startDate || endDate || new Date()).toLocaleDateString('ar-EG');

    res.json({
      success: true,
      data: {
        reportInfo: {
          station: station || { name: 'غير محدد' },
          startDate: startDate || startDateObj.toISOString().split('T')[0],
          endDate: endDate || startDateObj.toISOString().split('T')[0],
          dateRangeText: dateRangeText,
          generatedAt: getEgyptTime(),
          generatedAtFormatted: formatEgyptTime(getEgyptTime()),
          reportType: 'daily_production',
          reportTypeLabel: 'تقرير الإنتاج اليومي'
        },
        reportSettings: {
          invoiceNumber: reportSettings?.invoiceNumber || '',
          voltage: reportSettings?.voltage || '',
          pump: reportSettings?.pump || '',
          accountingNotes: reportSettings?.accountingNotes || ''
        },
        statistics: {
          totalTrips,
          totalActiveTrips,
          totalCancelledTrips,
          totalCubicMeters: totalCubicMeters.toFixed(2),
          reviewedTrips,
          pendingTrips,
          averageLoadPerTrip: totalActiveTrips > 0 ? (totalCubicMeters / totalActiveTrips).toFixed(2) : 0
        },
        analytics: {
          tripsByHour: Object.entries(tripsByHour).map(([hour, count]) => ({ hour, count })),
          tripsByDriver: Object.values(tripsByDriver),
          tripsByPourLocation: Object.values(tripsByPourLocation)
        },
        trips: formattedTrips,
        appliedFilters: {
          stationId,
          startDate: startDate || startDateObj.toISOString().split('T')[0],
          endDate: endDate || startDateObj.toISOString().split('T')[0],
          pourLocationId: pourLocationId || null,
          status: status || null,
          showCancelled: showCancelled === 'true'
        }
      }
    });

  } catch (err) {
    console.error('Error in GET /production-report/daily:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في جلب تقرير الإنتاج',
      error: err.message
    });
  }
});

/**
 * GET /api/production-report/summary
 * تقرير ملخص سريع (دون تفاصيل التربات)
 */
router.get('/summary', async (req, res) => {
  try {
    const allowedRoles = ['admin', 'gps', 'station_manager'];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'غير مصرح لك بهذه العملية'
      });
    }

    const { stationId, startDate, endDate, showCancelled } = req.query;

    if (!stationId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'المحطة وتاريخ البدء والانتهاء مطلوبة'
      });
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const egyptOffset = 2 * 60 * 60 * 1000;
    const queryStart = new Date(start.getTime() + egyptOffset);
    const queryEnd = new Date(end.getTime() + egyptOffset);

    let query = {
      stationId: new mongoose.Types.ObjectId(stationId),
      createdAt: { $gte: queryStart, $lte: queryEnd }
    };

    if (showCancelled !== 'true') {
      query.isCancelled = false;
    }

    const dailyStats = await Trip.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'Africa/Cairo'
            }
          },
          totalTrips: { $sum: 1 },
          totalCubicMeters: { $sum: '$loadMeters' },
          reviewedTrips: {
            $sum: { $cond: [{ $eq: ['$status', 'reviewed'] }, 1, 0] }
          },
          cancelledTrips: {
            $sum: { $cond: [{ $eq: ['$isCancelled', true] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        period: { startDate, endDate },
        dailyStats: dailyStats.map(stat => ({
          date: stat._id,
          totalTrips: stat.totalTrips,
          totalCubicMeters: stat.totalCubicMeters.toFixed(2),
          reviewedTrips: stat.reviewedTrips,
          pendingTrips: stat.totalTrips - stat.reviewedTrips,
          cancelledTrips: stat.cancelledTrips,
          activeTrips: stat.totalTrips - stat.cancelledTrips
        }))
      }
    });

  } catch (err) {
    console.error('Error in GET /production-report/summary:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في جلب الملخص'
    });
  }
});

module.exports = router;
