import express from 'express';
import { protect } from '../middleware/auth.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';

const router = express.Router();

// Get patient profile
router.get('/profile', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const patient = await User.findById(req.user.id).select('-password');
    if (!patient) {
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

// Update patient profile
router.put('/profile', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const patient = await User.findByIdAndUpdate(
      req.user.id,
      { $set: req.body },
      { new: true }
    ).select('-password');

    if (!patient) {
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

// Get patient appointments
router.get('/appointments', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const appointments = await Appointment.find({ patient: req.user.id })
      .populate('doctor', 'name email')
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

// Get patient prescriptions
router.get('/prescriptions', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const prescriptions = await Prescription.find({ patient: req.user.id })
      .populate('doctor', 'name email')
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

// Get patient medical records
router.get('/medical-records', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const records = await MedicalRecord.find({ patient: req.user.id })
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

// Create patient medical record (self-reported)
router.post('/medical-records', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const { title, description, date, notes } = req.body;

    const record = await MedicalRecord.create({
      patient: req.user.id,
      title,
      description,
      date: date || new Date(),
      notes: notes || '',
      // No doctor field - this is patient-created
    });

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

// Get patient analytics/statistics
router.get('/analytics', protect, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Patients only.' 
      });
    }

    const patientId = req.user.id;

    // Get counts
    const [appointmentsCount, prescriptionsCount, recordsCount, completedVisits] = await Promise.all([
      Appointment.countDocuments({ patient: patientId }),
      Prescription.countDocuments({ patient: patientId }),
      MedicalRecord.countDocuments({ patient: patientId }),
      Appointment.countDocuments({ patient: patientId, status: 'completed' })
    ]);

    // Get recent activity
    const recentAppointments = await Appointment.find({ patient: patientId })
      .sort({ date: -1 })
      .limit(5)
      .populate('doctor', 'name email');

    const recentPrescriptions = await Prescription.find({ patient: patientId })
      .sort({ datePrescribed: -1 })
      .limit(5)
      .populate('doctor', 'name email');

    res.json({
      success: true,
      data: {
        summary: {
          totalAppointments: appointmentsCount,
          totalPrescriptions: prescriptionsCount,
          totalMedicalRecords: recordsCount,
          completedVisits: completedVisits
        },
        recentActivity: {
          appointments: recentAppointments,
          prescriptions: recentPrescriptions
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

export default router;