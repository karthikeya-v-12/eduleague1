const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken, protect } = require('../middleware/auth');
const { isSupportedCollege, getCollegeDomains } = require('../config/colleges');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const buildAuthPayload = async (user) => {
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save();

  return {
    token,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      xp: user.xp,
      streak: user.streak,
      completedProblems: user.completedProblems || [],
      completedProblemKeys: user.completedProblemKeys || [],
      year: user.year,
      branch: user.branch,
      college: user.college,
      badges: user.badges,
      profilePicture: user.profilePicture
    }
  };
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').trim().normalizeEmail().isEmail().withMessage('Please provide a valid email').bail(),
  body('college').trim().notEmpty().withMessage('College is required')
    .custom((college) => {
      if (!isSupportedCollege(college)) {
        throw new Error('Please select a supported college');
      }
      return true;
    }),
  body('email').custom((email, { req }) => {
    const college = req.body.college;
    if (!college || !isSupportedCollege(college)) return true;

    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return true; // Let isEmail validator return the proper invalid email error
    }

    const domains = getCollegeDomains(college);
    const domain = normalizedEmail.split('@')[1] || '';

    if (!domains.includes(domain)) {
      throw new Error(`Email must use your college domain: ${domains.map((d) => `@${d}`).join(', ')}`);
    }
    return true;
  }),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('role').optional().isIn(['student', 'teacher']).withMessage('Invalid role')
], async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database unavailable. Start MongoDB or configure MONGODB_URI.'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, year, branch, department, college } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = req.body.role || 'student';

    // Check if user exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this email',
        code: 'EMAIL_ALREADY_EXISTS'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: normalizedRole,
      college,
      ...(normalizedRole === 'student' && { year, branch }),
      ...(normalizedRole === 'teacher' && { department })
    });

    const authPayload = await buildAuthPayload(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      ...authPayload
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this email',
        code: 'EMAIL_ALREADY_EXISTS'
      });
    }

    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors || {})[0]?.message;
      return res.status(400).json({
        success: false,
        message: firstError || 'Invalid registration details'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update streak
    await user.updateStreak();
    const authPayload = await buildAuthPayload(user);

    res.json({
      success: true,
      message: 'Login successful',
      ...authPayload
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/auth/google
// @desc    Login/Register user with Google ID token
// @access  Public
router.post('/google', async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        success: false,
        message: 'Google sign-in is not configured on server'
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database unavailable. Start MongoDB or configure MONGODB_URI.'
      });
    }

    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Google token is required'
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const email = String(payload?.email || '').trim().toLowerCase();
    const name = String(payload?.name || '').trim();

    if (!email || !name || !payload?.email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Google account email is not verified'
      });
    }

    let user = await User.findOne({ email });

    if (!user) {
      const generatedPassword = `GoogleAuthA1${Math.random().toString(36).slice(2, 10)}`;
      user = await User.create({
        name,
        email,
        password: generatedPassword,
        role: 'student',
        isVerified: true
      });
    }

    const authPayload = await buildAuthPayload(user);

    return res.json({
      success: true,
      message: 'Google login successful',
      ...authPayload
    });
  } catch (error) {
    const rawMessage = String(error?.message || 'Google authentication failed');
    let clientMessage = 'Google authentication failed';

    if (rawMessage.toLowerCase().includes('wrong recipient') || rawMessage.toLowerCase().includes('audience')) {
      clientMessage = 'Google client ID mismatch. Update Google client IDs in frontend and server .env and restart.';
    } else if (rawMessage.toLowerCase().includes('token used too late') || rawMessage.toLowerCase().includes('expired')) {
      clientMessage = 'Google token expired. Please try signing in again.';
    } else if (rawMessage.toLowerCase().includes('invalid issuer')) {
      clientMessage = 'Invalid Google token issuer.';
    }

    return res.status(401).json({
      success: false,
      message: clientMessage,
      error: rawMessage
    });
  }
});

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    // Check if user exists and token matches
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    // Generate new access token
    const newToken = generateToken(user._id);

    res.json({
      success: true,
      token: newToken
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', protect, async (req, res) => {
  try {
    // Clear refresh token
    req.user.refreshToken = null;
    await req.user.save();

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('completedProblems', 'title difficulty')
      .populate('projects', 'title status');

    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
