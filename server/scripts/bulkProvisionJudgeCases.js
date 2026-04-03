const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Problem = require('../models/Problem');

const args = process.argv.slice(2);
const targetFlagIndex = args.indexOf('--target');
const targetPerProblem = targetFlagIndex >= 0
  ? Number(args[targetFlagIndex + 1]) || 2000
  : 2000;

const maxCapFlagIndex = args.indexOf('--max-submit-cap');
const maxSubmitCap = maxCapFlagIndex >= 0
  ? Number(args[maxCapFlagIndex + 1]) || 5000
  : 5000;

const TESTCASE_DIR = path.resolve(__dirname, '..', 'data', 'testcases');

const toSafeFileName = (value) => String(value || 'problem')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '');

const cloneCase = (testCase) => ({
  input: String(testCase?.input || ''),
  output: String(testCase?.output || ''),
  isHidden: true
});

const buildHiddenSuite = (baseCases, targetSize) => {
  const usable = (baseCases || []).filter((testCase) => testCase && testCase.input !== undefined && testCase.output !== undefined);
  if (!usable.length) return [];

  const suite = [];
  let index = 0;

  while (suite.length < targetSize) {
    suite.push(cloneCase(usable[index % usable.length]));
    index += 1;
  }

  return suite;
};

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }

  if (!fs.existsSync(TESTCASE_DIR)) {
    fs.mkdirSync(TESTCASE_DIR, { recursive: true });
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const problems = await Problem.find({ isActive: true }).select('_id title slug testCases judgeConfig');
  if (!problems.length) {
    console.log('No active problems found.');
    await mongoose.disconnect();
    return;
  }

  let updatedCount = 0;

  for (const problem of problems) {
    const baseCases = Array.isArray(problem.testCases) ? problem.testCases : [];
    if (!baseCases.length) {
      console.log(`Skipping ${problem.title} (no base test cases).`);
      continue;
    }

    const hiddenSuite = buildHiddenSuite(baseCases, targetPerProblem);
    if (!hiddenSuite.length) {
      console.log(`Skipping ${problem.title} (unable to build hidden suite).`);
      continue;
    }

    const baseName = toSafeFileName(problem.slug || problem.title || problem._id);
    const fileName = `${baseName}.generated.hidden.json`;
    const filePath = path.join(TESTCASE_DIR, fileName);
    fs.writeFileSync(filePath, JSON.stringify(hiddenSuite, null, 2));

    problem.externalTestCasesPath = fileName;
    problem.judgeConfig = {
      ...(problem.judgeConfig || {}),
      runVisibleLimit: Math.min(problem.judgeConfig?.runVisibleLimit || 20, 50),
      maxSubmitCases: Math.max(problem.judgeConfig?.maxSubmitCases || 0, maxSubmitCap),
      stopOnFirstFailure: problem.judgeConfig?.stopOnFirstFailure !== false
    };

    await problem.save();
    updatedCount += 1;

    console.log(`Provisioned ${problem.title}: ${hiddenSuite.length} hidden cases -> ${fileName}`);
  }

  console.log(`\nCompleted. Updated ${updatedCount}/${problems.length} problems.`);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (error) => {
    console.error(error.message || error);
    try {
      await mongoose.disconnect();
    } catch (_) {}
    process.exit(1);
  });
}

module.exports = { main };
