const express = require('express');
const router = express.Router();
const InterviewQuestion = require('../models/InterviewQuestion');
const mockInterviewQuestions = require('../data/mockInterviewQuestions');

const ensureSeedData = async () => {
  const count = await InterviewQuestion.countDocuments({});
  if (count > 0) return;

  if (Array.isArray(mockInterviewQuestions) && mockInterviewQuestions.length) {
    await InterviewQuestion.insertMany(mockInterviewQuestions, { ordered: false });
  }
};

router.get('/', async (req, res) => {
  try {
    await ensureSeedData();

    const { company = 'All', difficulty } = req.query;
    const query = { isActive: true };

    if (company && company !== 'All') {
      query.company = company;
    }

    if (difficulty && difficulty !== 'All') {
      query.difficulty = difficulty;
    }

    const questions = await InterviewQuestion.find(query)
      .sort({ createdAt: -1 })
      .limit(500);

    res.json({ success: true, questions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
