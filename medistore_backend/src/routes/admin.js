import express from 'express';
import { getLogs, createLog, getUsers, updateUser, deleteUser } from '../controllers/admin.js';
import { protect, authorize } from '../middleware/auth.js';
import { createLog as createSystemLog } from '../middleware/logger.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';

const router = express.Router();

// Protect and authorize all routes
router.use(protect);
router.use(authorize('admin'));

// System logs routes
router.route('/logs')
  .get(getLogs)
  .post(createLog);

// User management routes
router.route('/users')
  .get(getUsers);

router.route('/users/:id')
  .put(updateUser)
  .delete(deleteUser);

// Medical Records management
router.get('/medical-records', async (req, res) => {
  try {
    const records = await MedicalRecord.find()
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

router.post('/medical-records', async (req, res) => {
  try {
    const { patientId, title, description, date, notes, attachments } = req.body;
    
    const record = await MedicalRecord.create({
      patient: patientId,
      doctor: req.user.id, // Use the logged-in admin's ID as doctor
      title,
      description,
      date: date || Date.now(),
      notes,
      attachments: attachments || []
    });

    const populatedRecord = await MedicalRecord.findById(record._id)
      .populate('patient', 'name email')
      .populate('doctor', 'name email');
    
    // Log the action
    await createSystemLog(
      'Medical Record Created (Admin)',
      req.user.id,
      `Admin created medical record "${title}" for patient ${populatedRecord.patient.name}`,
      req
    );
    
    res.status(201).json({
      success: true,
      data: populatedRecord
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.put('/medical-records/:id', async (req, res) => {
  try {
    const record = await MedicalRecord.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Medical record not found'
      });
    }
    
    res.json({
      success: true,
      data: record
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.delete('/medical-records/:id', async (req, res) => {
  try {
    const record = await MedicalRecord.findByIdAndDelete(req.params.id);
    
    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Medical record not found'
      });
    }
    
    res.json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Prescriptions management
router.get('/prescriptions', async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .populate('patient', 'name email')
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

router.post('/prescriptions', async (req, res) => {
  try {
    const { patientId, medicationName, dosage, duration, instructions } = req.body;
    
    const prescription = await Prescription.create({
      patient: patientId,
      doctor: req.user.id, // Use the logged-in admin's ID as doctor
      medicationName,
      dosage,
      duration,
      instructions,
      datePrescribed: Date.now()
    });

    const populatedPrescription = await Prescription.findById(prescription._id)
      .populate('patient', 'name email')
      .populate('doctor', 'name email');
    
    // Log the action
    await createSystemLog(
      'Prescription Created (Admin)',
      req.user.id,
      `Admin prescribed ${medicationName} (${dosage}) to patient ${populatedPrescription.patient.name}`,
      req
    );
    
    res.status(201).json({
      success: true,
      data: populatedPrescription
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.put('/prescriptions/:id', async (req, res) => {
  try {
    const prescription = await Prescription.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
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
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.delete('/prescriptions/:id', async (req, res) => {
  try {
    const prescription = await Prescription.findByIdAndDelete(req.params.id);
    
    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }
    
    res.json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Appointments management
router.get('/appointments', async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ date: -1 });
    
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

router.put('/appointments/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }
    
    res.json({
      success: true,
      data: appointment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.delete('/appointments/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }
    
    res.json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;