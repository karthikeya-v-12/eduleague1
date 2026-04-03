const mongoose = require('mongoose');
require('dotenv').config();

const Problem = require('../models/Problem');

async function main() {
  const [problemId, relativePath] = process.argv.slice(2);

  if (!problemId || !relativePath) {
    console.error('Usage: node scripts/attachExternalTestCases.js <problemId> <relativePath>');
    process.exit(1);
  }

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const problem = await Problem.findById(problemId);
  if (!problem) {
    console.error('Problem not found');
    process.exit(1);
  }

  problem.externalTestCasesPath = relativePath;
  await problem.save();

  console.log(`Attached external test cases: ${relativePath} -> ${problem.title}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  try {
    await mongoose.disconnect();
  } catch (_) {}
  process.exit(1);
});
