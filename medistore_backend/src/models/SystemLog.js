import mongoose from 'mongoose';

const systemLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: [true, 'Please specify the action']
  },
  performedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  details: {
    type: String,
    required: [true, 'Please provide action details']
  },
  ipAddress: String,
  userAgent: String
});

export default mongoose.model('SystemLog', systemLogSchema);