const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Submission = require('../models/Submission');
const Notification = require('../models/Notification');
const Room = require('../models/Room');
const Project = require('../models/Project');
const ForumThread = require('../models/ForumThread');
const Placement = require('../models/Placement');
const Problem = require('../models/Problem');

async function purgeAccountTraces() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const results = {};

    results.users = (await User.deleteMany({})).deletedCount;
    results.submissions = (await Submission.deleteMany({})).deletedCount;
    results.notifications = (await Notification.deleteMany({})).deletedCount;
    results.rooms = (await Room.deleteMany({})).deletedCount;
    results.projects = (await Project.deleteMany({})).deletedCount;
    results.forumThreads = (await ForumThread.deleteMany({})).deletedCount;

    results.placementsCreatedByUnset = (
      await Placement.updateMany(
        { createdBy: { $exists: true } },
        { $unset: { createdBy: '' } }
      )
    ).modifiedCount;

    results.problemsCreatedByUnset = (
      await Problem.updateMany(
        { createdBy: { $exists: true } },
        { $unset: { createdBy: '' } }
      )
    ).modifiedCount;

    console.log('purge-results', JSON.stringify(results));
  } catch (error) {
    console.error('purge-failed', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

purgeAccountTraces();
