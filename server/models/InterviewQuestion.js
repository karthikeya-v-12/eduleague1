const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema({
  company: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  question: {
    type: String,
    required: true,
    trim: true
  },
  topic: {
    type: String,
    default: ''
  },
  experience: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

interviewQuestionSchema.index({ company: 1, isActive: 1 });
interviewQuestionSchema.index({ difficulty: 1, isActive: 1 });

module.exports = mongoose.model('InterviewQuestion', interviewQuestionSchema);
