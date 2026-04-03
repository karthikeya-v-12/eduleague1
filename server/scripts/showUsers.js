const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

async function showUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const users = await User.find({}).select('-password -refreshToken');
    
    console.log(`📊 Total Users: ${users.length}\n`);
    console.log('=' .repeat(80));
    
    users.forEach((user, index) => {
      console.log(`\n👤 User ${index + 1}:`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   XP: ${user.xp}`);
      console.log(`   Streak: ${user.streak} days`);
      
      if (user.year && user.branch) {
        console.log(`   Year: ${user.year}, Branch: ${user.branch}`);
      }
      
      if (user.codingProfiles) {
        console.log(`   Coding Profiles:`);
        if (user.codingProfiles.leetcode?.username) {
          console.log(`      LeetCode: ${user.codingProfiles.leetcode.username} (${user.codingProfiles.leetcode.problemsSolved || 0} problems)`);
        }
        if (user.codingProfiles.codechef?.username) {
          console.log(`      CodeChef: ${user.codingProfiles.codechef.username} (${user.codingProfiles.codechef.rating || 0} rating)`);
        }
        if (user.codingProfiles.codeforces?.username) {
          console.log(`      Codeforces: ${user.codingProfiles.codeforces.username} (${user.codingProfiles.codeforces.rating || 0} rating)`);
        }
      }
      
      console.log(`   Created: ${user.createdAt}`);
      console.log('   ' + '-'.repeat(76));
    });
    
    console.log('\n' + '='.repeat(80));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

showUsers();
