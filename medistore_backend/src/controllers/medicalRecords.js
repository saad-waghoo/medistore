import MedicalRecord from '../models/MedicalRecord.js';

// @desc    Create new medical record
// @route   POST /api/medical-records
// @access  Private (Doctors only)
export const createMedicalRecord = async (req, res) => {
  try {
    // Add doctor to req.body
    req.body.doctor = req.user.id;

    const medicalRecord = await MedicalRecord.create(req.body);

    res.status(201).json({
      success: true,
      data: medicalRecord
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all medical records
// @route   GET /api/medical-records
// @access  Private
export const getMedicalRecords = async (req, res) => {
  try {
    let query;

    // If user is patient, only show their records
    if (req.user.role === 'patient') {
      query = MedicalRecord.find({ patient: req.user.id });
    }
    // If user is doctor, only show records they created
    else if (req.user.role === 'doctor') {
      query = MedicalRecord.find({ doctor: req.user.id });
    }
    // If admin, show all records
    else {
      query = MedicalRecord.find();
    }

    const medicalRecords = await query
      .populate({
        path: 'patient',
        select: 'name email'
      })
      .populate({
        path: 'doctor',
        select: 'name email'
      });

    res.status(200).json({
      success: true,
      count: medicalRecords.length,
      data: medicalRecords
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};