const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

async function deleteAllUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const result = await User.deleteMany({});
    
    console.log(`🗑️  Deleted ${result.deletedCount} users from database`);
    console.log('✅ All users removed successfully');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
  }
}

deleteAllUsers();
