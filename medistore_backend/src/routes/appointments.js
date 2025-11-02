import express from 'express';
import {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  requestAppointment
} from '../controllers/appointments.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // Protect all routes

router
  .route('/')
  .get(getAppointments)
  .post(authorize('patient', 'doctor', 'admin'), createAppointment);

router
  .route('/request')
  .post(authorize('patient'), requestAppointment);

router
  .route('/:id')
  .put(authorize('patient', 'doctor', 'admin'), updateAppointment)
  .delete(authorize('patient', 'doctor', 'admin'), deleteAppointment);

export default router;