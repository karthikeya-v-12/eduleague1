require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const generatedProblems = require('./generateProblems');
const mockProblems = require('../data/mockProblems');

const toSlug = (title = '') => String(title)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '');

const buildSeedPool = () => {
  const combined = [...(Array.isArray(mockProblems) ? mockProblems : []), ...(Array.isArray(generatedProblems) ? generatedProblems : [])];

  const bySlug = new Map();
  combined.forEach((item) => {
    const slug = item.slug || toSlug(item.title);
    if (!slug) return;
    if (!bySlug.has(slug)) {
      bySlug.set(slug, {
        ...item,
        slug,
        _id: undefined
      });
    }
  });

  return Array.from(bySlug.values());
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in server/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const seedPool = buildSeedPool();
  const existing = await Problem.find({}, 'slug').lean();
  const existingSlugs = new Set(existing.map((p) => String(p.slug || '').trim()).filter(Boolean));

  const missing = seedPool.filter((item) => !existingSlugs.has(item.slug));

  if (!missing.length) {
    const total = await Problem.countDocuments({});
    console.log(`No new problems to insert. Current total: ${total}`);
    await mongoose.disconnect();
    return;
  }

  await Problem.insertMany(missing, { ordered: false });
  const total = await Problem.countDocuments({});

  console.log(`Inserted ${missing.length} problems.`);
  console.log(`Total problems in DB: ${total}`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed problems:', error.message);
  try {
    await mongoose.disconnect();
  } catch (_) {
    // ignore disconnect errors in failure path
  }
  process.exit(1);
});
