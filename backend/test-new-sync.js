// Test the new sync implementation
const { syncUserLeetCode } = require('./src/services/sync/sync.service');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testSync() {
  try {
    // Get first user with LeetCode profile
    const linkedProfile = await prisma.linkedProfile.findFirst({
      where: { platform: 'LEETCODE' },
      include: { user: true }
    });
    
    if (!linkedProfile) {
      console.log('No LeetCode profiles found');
      return;
    }
    
    console.log(`Testing sync for ${linkedProfile.user.username}...`);
    
    const result = await syncUserLeetCode(linkedProfile.userId, linkedProfile.id);
    
    console.log('\nSync Result:', result);
    
    // Check how many problems are now in database
    const problemCount = await prisma.solvedProblem.count({
      where: { userId: linkedProfile.userId }
    });
    
    console.log(`\nProblems in database: ${problemCount}`);
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testSync();
