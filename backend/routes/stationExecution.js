// backend/routes/stationExecution.js
const express = require('express');
const router = express.Router();
const StationExecution = require('../models/StationExecution');

// ====================== Middleware Logging ======================
router.use((req, res, next) => {
  console.log(`📍 [StationExecution] ${req.method} ${req.originalUrl}`);
  console.log(`📍 Query Params:`, req.query);
  console.log(`📍 Params:`, req.params);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log(`📍 Body:`, req.body);
  }
  next();
});

// Get all records
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search && search.trim() !== '') {
      query = {
        $or: [
          { employeeName: { $regex: search.trim(), $options: 'i' } },
          { employeeCode: { $regex: search.trim(), $options: 'i' } },
          { location: { $regex: search.trim(), $options: 'i' } }
        ]
      };
    }

    const data = await StationExecution.find(query)
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (err) {
    console.error('❌ GET /station-execution Error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create new record
router.post('/', async (req, res) => {
  try {
    const { employeeCode } = req.body;

    if (!employeeCode) {
      return res.status(400).json({
        success: false,
        message: 'كود الموظف مطلوب'
      });
    }

    // Check if employeeCode already exists
    const existing = await StationExecution.findOne({ employeeCode });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'كود الموظف موجود مسبقاً'
      });
    }

    const newRecord = new StationExecution(req.body);
    await newRecord.save();

    console.log(`✅ New StationExecution created with ID: ${newRecord._id}`);

    res.status(201).json({
      success: true,
      message: 'تم إضافة السجل بنجاح',
      data: newRecord
    });
  } catch (err) {
    console.error('❌ POST Error:', err.message);
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update record
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`🔄 Attempting to UPDATE record with ID: ${id}`);

    if (!id) {
      return res.status(400).json({ success: false, message: 'معرف السجل مطلوب' });
    }

    const updated = await StationExecution.findByIdAndUpdate(
      id,
      req.body,
      { 
        new: true, 
        runValidators: true 
      }
    );

    if (!updated) {
      console.log(`⚠️ Record with ID ${id} not found`);
      return res.status(404).json({ 
        success: false, 
        message: 'السجل غير موجود' 
      });
    }

    console.log(`✅ Record updated successfully: ${updated._id}`);

    res.json({
      success: true,
      message: 'تم التعديل بنجاح',
      data: updated
    });
  } catch (err) {
    console.error('❌ PUT Error:', err.message);
    res.status(400).json({ 
      success: false, 
      message: err.message 
    });
  }
});

// Delete record
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Attempting to DELETE record with ID: ${id}`);

    const deleted = await StationExecution.findByIdAndDelete(id);
   
    if (!deleted) {
      return res.status(404).json({ 
        success: false, 
        message: 'السجل غير موجود' 
      });
    }

    console.log(`✅ Record deleted successfully: ${id}`);

    res.json({
      success: true,
      message: 'تم حذف السجل بنجاح'
    });
  } catch (err) {
    console.error('❌ DELETE Error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;