const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspectAjay() {
  const username = 'ajay'; 
  console.log(`Inspecting user: ${username}...`);

  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      linkedProfiles: true,
      stats: true,
      college: true,
    }
  });

  if (!user) {
    console.log("User not found!");
    return;
  }

  console.log("User Found:", user.id);
  console.log("College:", user.college?.name);
  console.log("Linked Profiles:", user.linkedProfiles);
  console.log("User Stats (Global):", user.stats);

  const problemCount = await prisma.solvedProblem.count({
    where: { userId: user.id }
  });
  console.log("Total SolvedProblems in DB:", problemCount);

  // Check recent problem dates
  const recentProblems = await prisma.solvedProblem.findMany({
    where: { userId: user.id },
    orderBy: { solvedAt: 'desc' },
    take: 3
  });
  console.log("Recent 3 Problems:", recentProblems.map(p => ({ title: p.title, solvedAt: p.solvedAt })));
}

inspectAjay()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
