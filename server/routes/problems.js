const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Problem = require('../models/Problem');
const { withFixedStarterCode } = require('../utils/starterCodeGenerator');
const mockProblems = require('../data/mockProblems');

const toSlug = (title = '') => String(title)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '');

const ensureProblemSeedData = async () => {
  if (!Array.isArray(mockProblems) || !mockProblems.length) return;

  const existing = await Problem.find({}, 'title').lean();
  const existingTitles = new Set(existing.map((item) => String(item.title || '').trim().toLowerCase()));

  const missing = mockProblems.filter((item) => {
    const normalizedTitle = String(item?.title || '').trim().toLowerCase();
    return normalizedTitle && !existingTitles.has(normalizedTitle);
  });

  if (!missing.length) return;

  const prepared = missing.map((item) => ({
    ...item,
    slug: item.slug || toSlug(item.title)
  }));

  await Problem.insertMany(prepared, { ordered: false });
};

// GET /api/problems - Get all problems
router.get('/', async (req, res) => {
  try {
    await ensureProblemSeedData();

    const { difficulty, topic, company } = req.query;
    let query = { isActive: true };
    
    if (difficulty) query.difficulty = difficulty;
    if (topic) query.topics = topic;
    if (company) query.companyTags = company;

    const problems = await Problem.find(query).select('-solution');
    const normalizedProblems = problems.map((problem) => withFixedStarterCode(problem.toObject()));
    res.json({ success: true, count: normalizedProblems.length, problems: normalizedProblems });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/problems/:id - Get problem by ID
router.get('/:id', async (req, res) => {
  try {
    await ensureProblemSeedData();

    const problem = await Problem.findById(req.params.id).select('-solution');
    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }
    const normalizedProblem = withFixedStarterCode(problem.toObject());
    res.json({ success: true, problem: normalizedProblem });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/problems - Create problem (teacher only)
router.post('/', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const normalizedPayload = withFixedStarterCode(req.body);
    const problem = await Problem.create({ ...normalizedPayload, createdBy: req.user.id });
    res.status(201).json({ success: true, problem: withFixedStarterCode(problem.toObject()) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
