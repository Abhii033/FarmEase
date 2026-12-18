const jwt = require('jsonwebtoken');
const User = require('../models/User');
const createHttpError = require('../utils/httpError');

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw createHttpError('JWT_SECRET is not configured on the server', 500);
  }

  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    location: user.location,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Register a new farmer or equipment owner account.
 */
async function registerUser(req, res, next) {
  try {
    const { name, email, password, role, phone, location } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(
        createHttpError('An account with that email already exists', 409)
      );
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role || 'farmer',
      phone: phone ? String(phone).trim() : '',
      location: location ? String(location).trim() : '',
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticate an existing user and return a JWT.
 */
async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password'
    );

    if (!user || !(await user.comparePassword(password))) {
      return next(createHttpError('Invalid email or password', 401));
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Return the currently authenticated user's profile.
 */
function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
