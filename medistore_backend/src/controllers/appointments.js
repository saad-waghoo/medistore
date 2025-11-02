import Appointment from '../models/Appointment.js';
import User from '../models/User.js';

// @desc    Request appointment with doctor by email
// @route   POST /api/appointments/request
// @access  Private (Patient)
export const requestAppointment = async (req, res) => {
  try {
    const { doctorEmail, date, time } = req.body;

    // Find doctor by email
    const doctor = await User.findOne({ email: doctorEmail, role: 'doctor' });
    
    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor not found with that email address'
      });
    }

    // Create appointment with pending status
    const appointment = await Appointment.create({
      patient: req.user.id,
      doctor: doctor._id,
      date,
      time,
      status: 'pending'
    });

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('patient', 'name email')
      .populate('doctor', 'name email');

    res.status(201).json({
      success: true,
      data: populatedAppointment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private
export const createAppointment = async (req, res) => {
  try {
    // Add user to req.body
    req.body.patient = req.user.id;

    const appointment = await Appointment.create(req.body);

    res.status(201).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private
export const getAppointments = async (req, res) => {
  try {
    let query;

    // If user is patient, only show their appointments
    if (req.user.role === 'patient') {
      query = Appointment.find({ patient: req.user.id });
    }
    // If user is doctor, only show their appointments
    else if (req.user.role === 'doctor') {
      query = Appointment.find({ doctor: req.user.id });
    }
    // If admin, show all appointments
    else {
      query = Appointment.find();
    }

    const appointments = await query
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
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
export const updateAppointment = async (req, res) => {
  try {
    let appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Make sure user is appointment owner or admin
    if (
      appointment.patient.toString() !== req.user.id &&
      req.user.role !== 'admin' &&
      appointment.doctor.toString() !== req.user.id
    ) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to update this appointment'
      });
    }

    appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Delete appointment
// @route   DELETE /api/appointments/:id
// @access  Private
export const deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Make sure user is appointment owner or admin
    if (
      appointment.patient.toString() !== req.user.id &&
      req.user.role !== 'admin' &&
      appointment.doctor.toString() !== req.user.id
    ) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to delete this appointment'
      });
    }

    await appointment.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};