const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCollege() {
  const uuid = 'f6ee2d77-32c8-4101-882c-a350960fdb6a';

  console.log(`Checking for UUID: ${uuid}`);

  // 1. Find the 'Bad' college (where Name is this UUID)
  const badCollege = await prisma.college.findUnique({
    where: { name: uuid }
  });
  console.log("Bad College (Name=UUID):", badCollege);

  // 2. Find the 'Real' college (where ID is this UUID)
  const realCollege = await prisma.college.findUnique({
    where: { id: uuid }
  });
  console.log("Real College (ID=UUID):", realCollege);
}

checkCollege()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
