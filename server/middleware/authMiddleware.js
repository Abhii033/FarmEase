const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verify JWT from the Authorization header and attach the user to req.user.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      const error = new Error('Authentication required. Please log in.');
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      const error = new Error('JWT_SECRET is not configured on the server');
      error.statusCode = 500;
      return next(error);
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);

    if (!user) {
      const error = new Error('User belonging to this token no longer exists');
      error.statusCode = 401;
      return next(error);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Restrict access to users whose role matches one of the allowed roles.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const error = new Error(
        'You do not have permission to perform this action'
      );
      error.statusCode = 403;
      return next(error);
    }
    return next();
  };
}

module.exports = {
  protect,
  authorizeRoles,
};
