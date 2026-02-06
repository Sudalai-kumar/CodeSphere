const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSyncedData() {
  try {
    // Count problems in SolvedProblems table for sudalai kumar
    const user = await prisma.user.findFirst({
      where: { username: 'sudalai kumar' }
    });
    
    if (!user) {
      console.log('User not found');
      return;
    }
    
    const problemCount = await prisma.solvedProblem.count({
      where: { 
        userId: user.id,
        platform: 'LEETCODE'
      }
    });
    
    const breakdown = await prisma.solvedProblem.groupBy({
      by: ['difficulty'],
      _count: { difficulty: true },
      where: {
        userId: user.id,
        platform: 'LEETCODE'
      }
    });
    
    console.log(`\n📊 SolvedProblems table for ${user.username}:`);
    console.log(`Total problems stored: ${problemCount}`);
    console.log(`Breakdown:`, breakdown);
    
    const userStats = await prisma.userStats.findUnique({
      where: { userId: user.id }
    });
    
    console.log(`\n📈 UserStats table:`);
    console.log(`Total: ${userStats.easySolved}E + ${userStats.mediumSolved}M + ${userStats.hardSolved}H = ${userStats.totalPoints} points`);
    
    console.log(`\n⚠️  Gap: ${userStats.easySolved + userStats.mediumSolved + userStats.hardSolved - problemCount} problems missing from SolvedProblems table`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkSyncedData();
