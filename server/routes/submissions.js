const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { protect } = require('../middleware/auth');
const { executeWithTestCases } = require('../utils/codeExecutor');
const Submission = require('../models/Submission');
const Problem = require('../models/Problem');
const User = require('../models/User');

const DEFAULT_RUN_VISIBLE_LIMIT = 20;
const DEFAULT_MAX_SUBMIT_CASES = 5000;

const loadExternalTestCases = (relativePath) => {
  if (!relativePath) return [];

  const baseDir = path.resolve(__dirname, '..', 'data', 'testcases');
  const sanitizedRelative = relativePath.replace(/^[/\\]+/, '');
  const fullPath = path.resolve(baseDir, sanitizedRelative);

  // Prevent path traversal outside the testcases directory.
  if (!fullPath.startsWith(baseDir)) {
    return [];
  }

  if (!fs.existsSync(fullPath)) {
    return [];
  }

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
};

const sanitizeExecutionResultForClient = (executionResult, testCases = []) => {
  if (!executionResult?.results?.length) {
    return executionResult;
  }

  const sanitizedResults = executionResult.results.map((result, index) => {
    const testCase = testCases[index] || {};
    if (!testCase.isHidden) {
      return result;
    }

    return {
      ...result,
      input: '[Hidden]',
      expectedOutput: '[Hidden]',
      actualOutput: result.passed ? '[Hidden]' : (result.actualOutput || ''),
      isHidden: true
    };
  });

  return {
    ...executionResult,
    results: sanitizedResults
  };
};

const resolveExecutionSource = async ({ problemId, testCases }) => {
  const hasInlineCases = Array.isArray(testCases) && testCases.length > 0;
  const isMongoId = problemId && mongoose.Types.ObjectId.isValid(problemId);

  if (isMongoId) {
    const problem = await Problem.findById(problemId);
    if (problem) {
      const externalTestCases = loadExternalTestCases(problem.externalTestCasesPath);
      const mergedTestCases = [...(problem.testCases || []), ...externalTestCases];

      return {
        problem,
        testCases: mergedTestCases,
        persisted: true
      };
    }
  }

  if (hasInlineCases) {
    return {
      problem: null,
      testCases,
      persisted: false
    };
  }

  return {
    problem: null,
    testCases: [],
    persisted: false
  };
};

// @route   POST /api/submissions/run
// @desc    Run code against test cases without saving submission
// @access  Private
router.post('/run', protect, async (req, res) => {
  try {
    const { problemId, code, language, testCases, customInput, customExpectedOutput } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        message: 'Code and language are required'
      });
    }

    const source = await resolveExecutionSource({ problemId, testCases });
    const hasCustomInput = typeof customInput === 'string' && customInput.trim().length > 0;
    const hasCustomExpectedOutput = typeof customExpectedOutput === 'string' && customExpectedOutput.trim().length > 0;

    if (!source.testCases.length && !hasCustomInput) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found and no test cases provided'
      });
    }

    let testsToRun = [];
    if (hasCustomInput) {
      testsToRun = [{
        input: customInput,
        output: hasCustomExpectedOutput ? customExpectedOutput.trim() : undefined,
        isHidden: false
      }];
    } else {
      const visibleTestCases = (source.testCases || []).filter((testCase) => !testCase.isHidden);
      const baseRunSet = visibleTestCases.length ? visibleTestCases : (source.testCases || []);
      const runLimit = source.problem?.judgeConfig?.runVisibleLimit || DEFAULT_RUN_VISIBLE_LIMIT;
      testsToRun = baseRunSet.slice(0, runLimit);
    }

    const executionResult = await executeWithTestCases(code, language, testsToRun);

    res.json({
      success: true,
      executionResult,
      judgeMeta: {
        mode: hasCustomInput ? 'custom' : 'visible',
        totalAvailableCases: (source.testCases || []).length,
        executedCases: testsToRun.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/submissions
// @desc    Submit code for a problem
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { problemId, code, language, testCases, xpReward = 0, problemTitle = 'Practice Problem' } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        message: 'Code and language are required'
      });
    }

    const source = await resolveExecutionSource({ problemId, testCases });
    if (!source.testCases.length) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found and no test cases provided'
      });
    }

    // Execute code with test cases
    const allSubmissionCases = source.testCases || [];
    const maxSubmitCases = source.problem?.judgeConfig?.maxSubmitCases || DEFAULT_MAX_SUBMIT_CASES;
    const submissionTestCases = allSubmissionCases.slice(0, maxSubmitCases);
    const stopOnFirstFailure = source.problem?.judgeConfig?.stopOnFirstFailure !== false;

    const executionResult = await executeWithTestCases(
      code,
      language,
      submissionTestCases,
      { stopOnFirstFailure }
    );

    // Determine status
    let status = 'Wrong Answer';
    if (executionResult.allPassed) {
      status = 'Accepted';
    } else if (executionResult.results[0]?.error) {
      if (executionResult.results[0].status.includes('Compilation')) {
        status = 'Compilation Error';
      } else if (executionResult.results[0].status.includes('Runtime')) {
        status = 'Runtime Error';
      } else if (executionResult.results[0].status.includes('Time Limit')) {
        status = 'Time Limit Exceeded';
      }
    }

    let submission;
    let earnedXP = 0;
    const normalizedProblemKey = String(problemId || problemTitle || '').trim();

    if (source.persisted && source.problem) {
      submission = await Submission.create({
        userId: req.user.id,
        problemId,
        problemKey: normalizedProblemKey,
        code,
        language,
        status,
        testCasesPassed: executionResult.passedCount,
        totalTestCases: executionResult.totalCount,
        runtime: executionResult.results[0]?.time,
        memory: executionResult.results[0]?.memory
      });

      source.problem.totalSubmissions += 1;
      if (status === 'Accepted') {
        source.problem.acceptedSubmissions += 1;
      }
      await source.problem.updateAcceptanceRate();

      const alreadySolvedPersisted =
        status === 'Accepted' &&
        req.user.completedProblems.some((completedId) => completedId.toString() === problemId.toString());

      if (
        status === 'Accepted' &&
        !alreadySolvedPersisted
      ) {
        req.user.completedProblems.push(problemId);
        await req.user.addXP(source.problem.xpReward);
        await req.user.updateStreak();
      }

      earnedXP = status === 'Accepted' ? source.problem.xpReward : 0;
    } else {
      submission = await Submission.create({
        userId: req.user.id,
        problemId: null,
        problemKey: normalizedProblemKey,
        code,
        language,
        status,
        testCasesPassed: executionResult.passedCount,
        totalTestCases: executionResult.totalCount,
        runtime: executionResult.results[0]?.time || null,
        memory: executionResult.results[0]?.memory || null,
        errorMessage: null
      });
      const alreadySolvedByKey =
        status === 'Accepted' &&
        (req.user.completedProblemKeys || []).includes(normalizedProblemKey);

      if (status === 'Accepted' && !alreadySolvedByKey) {
        req.user.completedProblemKeys = [...(req.user.completedProblemKeys || []), normalizedProblemKey];
        earnedXP = Number(xpReward) || 0;
        if (earnedXP > 0) {
          await req.user.addXP(earnedXP);
        }
        await req.user.updateStreak();
      } else {
        earnedXP = 0;
      }
    }

    const freshUser = await User.findById(req.user.id).select('xp streak completedProblems completedProblemKeys');

    res.json({
      success: true,
      submission,
      executionResult: sanitizeExecutionResultForClient(executionResult, submissionTestCases),
      xpEarned: earnedXP,
      userProgress: {
        xp: freshUser?.xp || 0,
        streak: freshUser?.streak || 0,
        completedProblems: freshUser?.completedProblems || [],
        completedProblemKeys: freshUser?.completedProblemKeys || []
      },
      judgeMeta: {
        totalAvailableCases: allSubmissionCases.length,
        executedCases: submissionTestCases.length,
        wasCapped: allSubmissionCases.length > submissionTestCases.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/submissions/user/:userId
// @desc    Get user submissions
// @access  Private
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const isOwnData = req.user.id.toString() === req.params.userId.toString();
    const isPrivileged = ['admin', 'teacher'].includes(req.user.role);

    if (!isOwnData && !isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view these submissions'
      });
    }

    const submissions = await Submission.find({ userId: req.params.userId })
      .populate('problemId', 'title difficulty')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      count: submissions.length,
      submissions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/submissions/problem/:problemId
// @desc    Get problem submissions
// @access  Private
router.get('/problem/:problemId', protect, async (req, res) => {
  try {
    const problemParam = String(req.params.problemId || '').trim();
    const isMongoProblemId = mongoose.Types.ObjectId.isValid(problemParam);

    const submissions = await Submission.find({
      userId: req.user.id,
      ...(isMongoProblemId
        ? { $or: [{ problemId: problemParam }, { problemKey: problemParam }] }
        : { problemKey: problemParam })
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      count: submissions.length,
      submissions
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
