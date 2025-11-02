import mongoose from 'mongoose';

const prescriptionSchema = new mongoose.Schema({
  doctor: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  patient: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  medicationName: {
    type: String,
    required: [true, 'Please add medication name']
  },
  dosage: {
    type: String,
    required: [true, 'Please add dosage']
  },
  duration: {
    type: String,
    required: [true, 'Please add duration']
  },
  instructions: String,
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  datePrescribed: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Prescription', prescriptionSchema);