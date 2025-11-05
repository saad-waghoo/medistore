import SystemLog from '../models/SystemLog.js';

/**
 * Create a system log entry
 * @param {string} action - The action performed
 * @param {string} userId - The user who performed the action
 * @param {string} details - Additional details about the action
 * @param {Object} req - Express request object (optional)
 */
export const createLog = async (action, userId, details, req = null) => {
  try {
    await SystemLog.create({
      action,
      performedBy: userId,
      details,
      ipAddress: req?.ip || 'Unknown',
      userAgent: req?.headers['user-agent'] || 'Unknown'
    });
  } catch (error) {
    console.error('Failed to create system log:', error);
  }
};

/**
 * Middleware to log successful actions
 */
export const logAction = (action) => {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;
    
    // Override send function
    res.send = function(data) {
      // Check if response was successful (2xx status)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Create log asynchronously (don't wait)
        createLog(action, req.user?.id, `${action} - ${req.method} ${req.originalUrl}`, req)
          .catch(err => console.error('Logging failed:', err));
      }
      
      // Call original send
      return originalSend.call(this, data);
    };
    
    next();
  };
};

export default { createLog, logAction };
