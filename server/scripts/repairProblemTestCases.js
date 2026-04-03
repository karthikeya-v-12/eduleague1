require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const Problem = require('../models/Problem');

const normalizeString = (value, fallback) => {
  const text = String(value === undefined || value === null ? '' : value).trim();
  return text || fallback;
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in server/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const problems = await Problem.find({}).select('title testCases').lean();
  let updatedProblems = 0;
  let fixedTestCases = 0;

  for (const problem of problems) {
    const originalCases = Array.isArray(problem.testCases) ? problem.testCases : [];
    if (!originalCases.length) continue;

    let changed = false;
    let fixedInProblem = 0;
    const repairedCases = originalCases.map((testCase, index) => {
      const repairedInput = normalizeString(testCase?.input, `Sample input ${index + 1}`);
      const repairedOutput = normalizeString(testCase?.output, `Sample output ${index + 1}`);

      if (repairedInput !== String(testCase?.input ?? '') || repairedOutput !== String(testCase?.output ?? '')) {
        changed = true;
        fixedInProblem += 1;
      }

      return {
        ...testCase,
        input: repairedInput,
        output: repairedOutput
      };
    });

    if (changed) {
      await Problem.updateOne({ _id: problem._id }, { $set: { testCases: repairedCases } });
      updatedProblems += 1;
      fixedTestCases += fixedInProblem;
    }
  }

  console.log(`Updated problems: ${updatedProblems}`);
  console.log(`Fixed test cases: ${fixedTestCases}`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to repair test cases:', error.message);
  try {
    await mongoose.disconnect();
  } catch (_) {
    // ignore
  }
  process.exit(1);
});
