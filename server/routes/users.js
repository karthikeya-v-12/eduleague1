const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { uploadSingle, deleteFile } = require('../middleware/upload');
const User = require('../models/User');
const Submission = require('../models/Submission');
const path = require('path');

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const cap = (value, max) => Math.min(max, Math.max(0, value));

const scoreFromRank = (rank, maxPoints, logMultiplier) => {
  const r = toNumber(rank, 0);
  if (!r || r <= 0) return 0;
  return cap(Math.round(maxPoints - (Math.log10(r) * logMultiplier)), maxPoints);
};

const computeLeaderboardScore = (user = {}, solvedProblems = 0) => {
  const lc = user.codingProfiles?.leetcode || {};
  const cc = user.codingProfiles?.codechef || {};
  const cf = user.codingProfiles?.codeforces || {};

  const websiteSolvedScore = cap(solvedProblems * 6, 280);

  const leetcodeScore =
    cap(Math.round(toNumber(lc.problemsSolved, 0) * 0.5), 140) +
    cap(Math.round(toNumber(lc.rating, 0) / 20), 120) +
    scoreFromRank(lc.ranking, 80, 20);

  const codechefScore =
    cap(Math.round(toNumber(cc.rating, 0) / 25), 110) +
    cap(Math.round(toNumber(cc.stars, 0) * 8), 40) +
    scoreFromRank(cc.globalRank, 60, 15);

  const codeforcesScore =
    cap(Math.round(toNumber(cf.rating, 0) / 25), 120);

  const totalScore = websiteSolvedScore + leetcodeScore + codechefScore + codeforcesScore;

  return {
    totalScore,
    breakdown: {
      websiteSolvedScore,
      leetcodeScore,
      codechefScore,
      codeforcesScore
    }
  };
};

// @route   GET /api/users
// @desc    Get all users (teachers only)
// @access  Private/Teacher
router.get('/', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { year, branch, role } = req.query;
    
    let query = {};
    if (year) query.year = year;
    if (branch) query.branch = branch;
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password -refreshToken')
      .sort({ xp: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken')
      .populate('completedProblems', 'title difficulty xpReward')
      .populate('projects', 'title status category');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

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

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    // Users can only update their own profile
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this profile'
      });
    }

    const { name, skills, interests, codingProfiles, targetRole, college, branch, year, cgpa } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, skills, interests, codingProfiles, targetRole, college, branch, year, cgpa },
      { new: true, runValidators: true }
    ).select('-password -refreshToken');

    res.json({
      success: true,
      message: 'Profile updated successfully',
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

// @route   POST /api/users/upload-avatar
// @desc    Upload profile picture
// @access  Private
router.post('/upload-avatar', protect, uploadSingle('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Delete old avatar if exists
    if (req.user.profilePicture) {
      const oldPath = path.join(__dirname, '..', req.user.profilePicture);
      try {
        await deleteFile(oldPath);
      } catch (err) {
        console.error('Error deleting old avatar:', err);
      }
    }

    // Update user with new avatar path
    const avatarPath = `/uploads/avatars/${req.file.filename}`;
    req.user.profilePicture = avatarPath;
    await req.user.save();

    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      profilePicture: avatarPath
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/users/upload-resume
// @desc    Upload resume
// @access  Private
router.post('/upload-resume', protect, uploadSingle('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const resumePath = `/uploads/resumes/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Resume uploaded successfully',
      resumePath,
      filename: req.file.originalname,
      size: req.file.size
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/users/leaderboard
// @desc    Get leaderboard
// @access  Public
router.get('/leaderboard/all', async (req, res) => {
  try {
    const { year, branch, college, limit = 100 } = req.query;

    let query = { role: 'student' };
    if (year) query.year = year;
    if (branch) query.branch = branch;
    if (college) query.college = college;

    const users = await User.find(query)
      .select('name year branch completedProblems codingProfiles')
      .limit(parseInt(limit));

    const userIds = users.map((user) => user._id);

    const acceptedByUser = await Submission.aggregate([
      {
        $match: {
          userId: { $in: userIds },
          status: 'Accepted'
        }
      },
      {
        $group: {
          _id: '$userId',
          solvedProblemIds: { $addToSet: '$problemId' },
          lastSubmissionAt: { $max: '$createdAt' }
        }
      }
    ]);

    const acceptedMap = new Map(
      acceptedByUser.map((entry) => [String(entry._id), entry])
    );

    const leaderboard = users.map((user) => {
      const aggregateStats = acceptedMap.get(String(user._id));
      const solvedProblems = aggregateStats?.solvedProblemIds?.length || 0;
      const score = computeLeaderboardScore(user, solvedProblems);

      return {
        ...user.toObject(),
        solvedProblems,
        lastSubmissionAt: aggregateStats?.lastSubmissionAt || null,
        rankingScore: score.totalScore,
        rankingBreakdown: score.breakdown
      };
    });

    leaderboard.sort((a, b) => {
      const scoreDiff = Number(b.rankingScore || 0) - Number(a.rankingScore || 0);
      if (scoreDiff !== 0) return scoreDiff;

      const solvedDiff = Number(b.solvedProblems || 0) - Number(a.solvedProblems || 0);
      if (solvedDiff !== 0) return solvedDiff;

      const lcDiff =
        Number(b.codingProfiles?.leetcode?.problemsSolved || 0) -
        Number(a.codingProfiles?.leetcode?.problemsSolved || 0);
      if (lcDiff !== 0) return lcDiff;

      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    res.json({
      success: true,
      count: leaderboard.length,
      leaderboard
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
