// backend/controllers/tribMovementController.js
const Station = require('../models/Station');
const Mixer = require('../models/Mixer');
const TribEmployee = require('../models/TribEmployee');
const Trip = require('../models/Trip');

console.log('✅ tribMovementController loaded');

// Stations
exports.createStation = async (req, res) => {
  try {
    const station = await Station.create(req.body);
    res.status(201).json(station);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getStations = async (req, res) => {
  try {
    const stations = await Station.find().sort({ createdAt: -1 });
    res.json(stations);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteStation = async (req, res) => {
  try {
    await Station.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'تم حذف المحطة' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Mixers
exports.createMixer = async (req, res) => {
  try {
    const mixer = await Mixer.create(req.body);
    res.status(201).json(mixer);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getMixers = async (req, res) => {
  try {
    const mixers = await Mixer.find().populate('station', 'name');
    res.json(mixers);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Employees
exports.createEmployee = async (req, res) => {
  try {
    const employee = await TribEmployee.create(req.body);
    res.status(201).json(employee);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getEmployees = async (req, res) => {
  try {
    const employees = await TribEmployee.find().populate('station', 'name');
    res.json(employees);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Trips
exports.createTrip = async (req, res) => {
  try {
    const trip = await Trip.create(req.body);
    res.status(201).json(trip);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getTrips = async (req, res) => {
  try {
    const trips = await Trip.find().populate('station', 'name').sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};