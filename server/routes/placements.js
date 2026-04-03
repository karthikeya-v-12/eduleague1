const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Placement = require('../models/Placement');
const mockPlacements = require('../data/mockPlacements');

const normalizeSeedPlacement = (item = {}) => ({
  company: item.company,
  package: Number(item.package) || 0,
  role: item.role || '',
  branch: item.branch || 'All',
  year: Number(item.year) || new Date().getFullYear(),
  studentsPlaced: Number(item.studentsPlaced) || 1,
  placedStudents: Array.isArray(item.placedStudents) ? item.placedStudents : [],
  visitDate: item.visitDate ? new Date(item.visitDate) : undefined,
  placedDate: item.placedDate ? new Date(item.placedDate) : (item.visitDate ? new Date(item.visitDate) : new Date()),
  eligibilityCriteria: item.eligibilityCriteria || '',
  interviewExperience: item.interviewExperience || '',
  selectionProcess: Array.isArray(item.selectionProcess) ? item.selectionProcess : []
});

const ensurePlacementSeedData = async () => {
  const existingCount = await Placement.countDocuments({});
  if (existingCount > 0) return;

  const seedRecords = (mockPlacements || []).map(normalizeSeedPlacement);
  if (!seedRecords.length) return;

  await Placement.insertMany(seedRecords, { ordered: false });
};

// @route   GET /api/placements
// @desc    Get all placements
// @access  Public
router.get('/', async (req, res) => {
  try {
    await ensurePlacementSeedData();

    const { branch, year, company } = req.query;

    const query = {};
    if (branch) query.branch = branch;
    if (year) query.year = parseInt(year);
    if (company) query.company = { $regex: company, $options: 'i' };

    const placements = await Placement.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: placements.length,
      placements
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/placements/stats
// @desc    Get placement statistics
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    await ensurePlacementSeedData();

    const { year } = req.query;

    const filteredPlacements = year
      ? await Placement.find({ year: parseInt(year) })
      : await Placement.find({});

    const stats = {
      totalPlacements: filteredPlacements.length,
      companiesVisited: [...new Set(filteredPlacements.map(p => p.company))].length,
      averagePackage: filteredPlacements.length
        ? filteredPlacements.reduce((sum, p) => sum + p.package, 0) / filteredPlacements.length
        : 0,
      highestPackage: Math.max(...filteredPlacements.map(p => p.package), 0),
      lowestPackage: filteredPlacements.length
        ? Math.min(...filteredPlacements.map(p => p.package))
        : 0,
      byBranch: {
        CSE: filteredPlacements.filter(p => p.branch === 'CSE').length,
        IT: filteredPlacements.filter(p => p.branch === 'IT').length,
        ECE: filteredPlacements.filter(p => p.branch === 'ECE').length
      }
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/placements/:id
// @desc    Get placement by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.id);
    
    if (!placement) {
      return res.status(404).json({
        success: false,
        message: 'Placement not found'
      });
    }

    res.json({
      success: true,
      placement
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/placements
// @desc    Add new placement record
// @access  Private/Teacher
router.post('/', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const {
      studentName,
      company,
      package: pkg,
      role,
      branch,
      year,
      selectionProcess,
      interviewExperience,
      eligibilityCriteria,
      studentsPlaced,
      placedStudents,
      visitDate
    } = req.body;

    const newPlacement = await Placement.create({
      studentName,
      company,
      package: pkg,
      role,
      branch,
      year,
      selectionProcess: selectionProcess || [],
      interviewExperience,
      eligibilityCriteria,
      studentsPlaced: studentsPlaced || 1,
      placedStudents: placedStudents || [],
      visitDate: visitDate || new Date(),
      placedDate: new Date(),
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Placement record added successfully',
      placement: newPlacement
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/placements/:id
// @desc    Update placement record
// @access  Private/Teacher
router.put('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const placement = await Placement.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!placement) {
      return res.status(404).json({
        success: false,
        message: 'Placement not found'
      });
    }

    res.json({
      success: true,
      message: 'Placement record updated successfully',
      placement
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/placements/:id
// @desc    Delete placement record
// @access  Private/Teacher
router.delete('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const placement = await Placement.findByIdAndDelete(req.params.id);

    if (!placement) {
      return res.status(404).json({
        success: false,
        message: 'Placement not found'
      });
    }

    res.json({
      success: true,
      message: 'Placement record deleted successfully'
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
