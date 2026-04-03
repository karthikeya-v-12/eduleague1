require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');

const fileArg = process.argv[2] || './scripts/users.json';
const resolvePath = (p) => (path.isAbsolute(p) ? p : path.join(__dirname, '..', p));

const requiredFields = ['name', 'email', 'password', 'role'];

const readUsersFile = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Users file not found: ${filePath}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error('Users file must contain a JSON array');
  }

  return parsed;
};

const validateUser = (user, index) => {
  for (const field of requiredFields) {
    if (!user[field]) {
      throw new Error(`Entry ${index + 1} is missing required field: ${field}`);
    }
  }

  if (!['student', 'teacher', 'admin'].includes(user.role)) {
    throw new Error(`Entry ${index + 1} has invalid role: ${user.role}`);
  }
};

const createUsers = async (users) => {
  let created = 0;
  let skipped = 0;

  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    validateUser(user, i);

    const existing = await User.findOne({ email: user.email.toLowerCase().trim() });
    if (existing) {
      skipped += 1;
      console.log(`SKIP: ${user.email} already exists`);
      continue;
    }

    await User.create({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      year: user.year,
      branch: user.branch,
      department: user.department
    });

    created += 1;
    console.log(`CREATE: ${user.email} (${user.role})`);
  }

  return { created, skipped };
};

(async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in environment');
    }

    const usersPath = resolvePath(fileArg);
    const users = readUsersFile(usersPath);

    await mongoose.connect(process.env.MONGODB_URI);
    const result = await createUsers(users);

    console.log('\nDone');
    console.log(`Created: ${result.created}`);
    console.log(`Skipped: ${result.skipped}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('bulkCreateUsers failed:', error.message);
    try {
      await mongoose.disconnect();
    } catch (_) {
      // ignore disconnect errors
    }
    process.exit(1);
  }
})();
