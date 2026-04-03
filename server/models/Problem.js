const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  examples: [{
    input: String,
    output: String,
    explanation: String
  }],
  starterCode: {
    javascript: String,
    python: String,
    java: String,
    cpp: String,
    sql: String
  },
  topics: [{
    type: String
  }],
  companyTags: [{
    type: String
  }],
  solution: {
    type: String
  },
  hints: [{
    type: String
  }],
  testCases: [{
    input: String,
    output: String,
    isHidden: {
      type: Boolean,
      default: false
    }
  }],
  externalTestCasesPath: {
    type: String,
    trim: true,
    default: ''
  },
  judgeConfig: {
    runVisibleLimit: {
      type: Number,
      default: 20,
      min: 1,
      max: 200
    },
    maxSubmitCases: {
      type: Number,
      default: 5000,
      min: 10,
      max: 20000
    },
    stopOnFirstFailure: {
      type: Boolean,
      default: true
    }
  },
  constraints: String,
  timeComplexity: String,
  spaceComplexity: String,
  xpReward: {
    type: Number,
    default: 10
  },
  acceptanceRate: {
    type: Number,
    default: 0
  },
  totalSubmissions: {
    type: Number,
    default: 0
  },
  acceptedSubmissions: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  dislikes: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for performance
problemSchema.index({ difficulty: 1 });
problemSchema.index({ topics: 1 });
problemSchema.index({ companyTags: 1 });
problemSchema.index({ isActive: 1 });
problemSchema.index({ acceptanceRate: -1 });
problemSchema.index({ totalSubmissions: -1 });

// Generate slug from title
problemSchema.pre('save', function(next) {
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Update acceptance rate
problemSchema.methods.updateAcceptanceRate = function() {
  if (this.totalSubmissions > 0) {
    this.acceptanceRate = Math.round((this.acceptedSubmissions / this.totalSubmissions) * 100);
  }
  return this.save();
};

module.exports = mongoose.model('Problem', problemSchema);
