import express from 'express';
import {
  getMedicalRecords,
  createMedicalRecord
} from '../controllers/medicalRecords.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // Protect all routes

router
  .route('/')
  .get(getMedicalRecords)
  .post(authorize('doctor', 'admin'), createMedicalRecord);

export default router;