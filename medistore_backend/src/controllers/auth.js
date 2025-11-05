import User from '../models/User.js';
import { createLog } from '../middleware/logger.js';

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      address,
      age,
      gender,
      bloodType,
      conditions,
      allergens,
      emergencyContact,
      emergencyRelationship,
      emergencyPhone
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email is already registered. Please use a different email or try logging in.'
      });
    }

    // Create user - whitelist fields we accept
    const userData = {
      name,
      email,
      password,
      role,
      phone: phone || '',
      address: address || '',
      age: age || null,
      gender: gender || '',
      bloodType: bloodType || '',
      conditions: Array.isArray(conditions) ? conditions : (conditions ? [conditions] : []),
      allergens: Array.isArray(allergens) ? allergens : (allergens ? [allergens] : []),
      emergencyContact: {
        name: emergencyContact || '',
        relationship: emergencyRelationship || '',
        phone: emergencyPhone || ''
      }
    };

    // Create user
    const user = await User.create(userData);

    // Log registration
    await createLog(
      'User Registration',
      user._id,
      `New ${role} account created: ${name} (${email})`,
      req
    );

    sendTokenResponse(user, 201, res);
  } catch (error) {
    // Check for duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Email is already registered. Please use a different email or try logging in.'
      });
    }

    res.status(400).json({
      success: false,
      error: error.message || 'Registration failed'
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an email and password'
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Log successful login
    await createLog(
      'User Login',
      user._id,
      `${user.role} logged in: ${user.name} (${user.email})`,
      req
    );

    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = user.getSignedJwtToken();

  // Remove password from output
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    token,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      address: user.address || '',
      age: user.age || null,
      gender: user.gender || '',
      bloodType: user.bloodType || '',
      conditions: user.conditions || [],
      allergens: user.allergens || [],
      emergencyContact: user.emergencyContact || { name: '', relationship: '', phone: '' }
    }
  });
};