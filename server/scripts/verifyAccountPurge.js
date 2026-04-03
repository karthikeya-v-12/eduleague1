const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Submission = require('../models/Submission');
const Notification = require('../models/Notification');
const Room = require('../models/Room');
const Project = require('../models/Project');
const ForumThread = require('../models/ForumThread');

async function verifyAccountPurge() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const counts = {
      users: await User.countDocuments({}),
      submissions: await Submission.countDocuments({}),
      notifications: await Notification.countDocuments({}),
      rooms: await Room.countDocuments({}),
      projects: await Project.countDocuments({}),
      forumThreads: await ForumThread.countDocuments({})
    };

    console.log('post-purge-counts', JSON.stringify(counts));
  } catch (error) {
    console.error('verify-failed', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

verifyAccountPurge();
