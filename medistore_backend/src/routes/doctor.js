import express from 'express';
import { protect } from '../middleware/auth.js';
import { createLog } from '../middleware/logger.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';

const router = express.Router();

// Search for patient by email
router.get('/patients/search', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ 
        success: false,
        error: 'Email is required' 
      });
    }

    const patient = await User.findOne({ 
      email: email.toLowerCase(), 
      role: 'patient' 
    }).select('-password');

    if (!patient) {
      return res.status(404).json({ 
        success: false,
        error: 'Patient not found with that email' 
      });
    }

    res.json({
      success: true,
      data: patient
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get specific patient details by ID
router.get('/patients/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const patient = await User.findById(req.params.id).select('-password');

    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({ 
        success: false,
        error: 'Patient not found' 
      });
    }

    res.json({
      success: true,
      data: patient
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get doctor's patients
router.get('/patients', protect, async (req, res) => {
  try {
    // Only allow doctors to access this route
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    // Find all appointments for this doctor to get patient IDs
    const appointments = await Appointment.find({ doctor: req.user.id });
    const patientIds = [...new Set(appointments.map(app => app.patient))];

    // Get patient details
    const patients = await User.find({
      _id: { $in: patientIds },
      role: 'patient'
    }).select('-password');

    res.json({
      success: true,
      data: patients
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get doctor's appointments
router.get('/appointments', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const appointments = await Appointment.find({ doctor: req.user.id })
      .populate('patient', 'name email')
      .sort({ date: 1 });

    res.json({
      success: true,
      data: appointments
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Create medical record
router.post('/medical-records', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const record = new MedicalRecord({
      ...req.body,
      doctor: req.user.id
    });

    await record.save();
    
    // Populate patient name for logging
    await record.populate('patient', 'name email');
    
    // Log the action
    await createLog(
      'Medical Record Created',
      req.user.id,
      `Created medical record "${record.title}" for patient ${record.patient.name}`,
      req
    );
    
    res.status(201).json({
      success: true,
      data: record
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get medical records
router.get('/medical-records', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    let query = {};
    
    if (req.query.patientId) {
      // If patientId is provided, show ALL records for that patient
      // (both doctor-created and patient self-reported)
      query.patient = req.query.patientId;
    } else {
      // If no patientId, show only records created by this doctor
      query.doctor = req.user.id;
    }

    const records = await MedicalRecord.find(query)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ date: -1 });

    res.json({
      success: true,
      data: records
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Create prescription
router.post('/prescriptions', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const prescription = new Prescription({
      ...req.body,
      doctor: req.user.id
    });

    await prescription.save();
    
    // Populate patient name for logging
    await prescription.populate('patient', 'name email');
    
    // Log the action
    await createLog(
      'Prescription Created',
      req.user.id,
      `Prescribed ${prescription.medicationName} (${prescription.dosage}) to patient ${prescription.patient.name}`,
      req
    );
    
    res.status(201).json({
      success: true,
      data: prescription
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Update prescription
router.put('/prescriptions/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const prescription = await Prescription.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id },
      req.body,
      { new: true }
    );

    if (!prescription) {
      return res.status(404).json({ 
        success: false,
        error: 'Prescription not found' 
      });
    }

    res.json({
      success: true,
      data: prescription
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get prescriptions
router.get('/prescriptions', protect, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Doctors only.' 
      });
    }

    const query = { doctor: req.user.id };
    if (req.query.patientId) {
      query.patient = req.query.patientId;
    }

    const prescriptions = await Prescription.find(query)
      .populate('patient', 'name email')
      .sort({ datePrescribed: -1 });

    res.json({
      success: true,
      data: prescriptions
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

export default router;