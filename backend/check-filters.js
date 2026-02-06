const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkData() {
  console.log('Checking SolvedProblems...\n');
  
  const problems = await prisma.solvedProblem.findMany({
    take: 5,
    include: { user: { select: { username: true } } }
  });
  
  console.log('Sample SolvedProblems:', JSON.stringify(problems, null, 2));
  
  console.log('\n\nChecking today filter...');
  const now = new Date();
  const startOfToday = new Date(now.setHours(0,0,0,0));
  console.log('Start of today:', startOfToday);
  
  const today = await prisma.solvedProblem.findMany({
    where: { solvedAt: { gte: startOfToday } },
    take: 5
  });  
  console.log('Problems today:', today.length);
  
  await prisma.$disconnect();
}

checkData();
