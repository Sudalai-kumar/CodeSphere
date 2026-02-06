const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserStats() {
  try {
    // Find the user
    const user = await prisma.user.findFirst({
      where: { username: 'sudalai kumar' },
      include: {
        stats: true,
        linkedProfiles: true
      }
    });
    
    if (!user) {
      console.log('User not found');
      return;
    }
    
    console.log('\n===== USER: sudalai kumar =====');
    console.log('Email:', user.email);
    console.log('\n--- Linked Profiles ---');
    user.linkedProfiles.forEach(profile => {
      console.log(`Platform: ${profile.platform}`);
      console.log(`Username: ${profile.username}`);
      console.log(`Verified: ${profile.isVerified}`);
      console.log(`Last Synced: ${profile.lastSyncedAt}`);
      console.log('---');
    });
    
    console.log('\n--- Stats ---');
    if (user.stats) {
      console.log(`Total Points: ${user.stats.totalPoints}`);
      console.log(`Easy Solved: ${user.stats.easySolved}`);
      console.log(`Medium Solved: ${user.stats.mediumSolved}`);
      console.log(`Hard Solved: ${user.stats.hardSolved}`);
      
      // Verify calculation
      const calculatedPoints = (user.stats.easySolved * 5) + 
                               (user.stats.mediumSolved * 10) + 
                               (user.stats.hardSolved * 20);
      console.log(`\nVerification:`);
      console.log(`Calculated: (${user.stats.easySolved} × 5) + (${user.stats.mediumSolved} × 10) + (${user.stats.hardSolved} × 20) = ${calculatedPoints}`);
      console.log(`Stored: ${user.stats.totalPoints}`);
      console.log(`Match: ${calculatedPoints === user.stats.totalPoints ? '✅ YES' : '❌ NO'}`);
    } else {
      console.log('No stats found');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserStats();
