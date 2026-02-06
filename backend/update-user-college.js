const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateUserCollege() {
  const username = 'sudalai kumar'; 
  const targetCollegeName = 'Madras Institute of Technology, Anna University';

  console.log(`Updating college for user: ${username}...`);

  // 1. Find User
  const user = await prisma.user.findUnique({
    where: { username: username }
  });

  if (!user) {
    console.error(`User '${username}' not found.`);
    return;
  }

  console.log(`Found User: ${user.username} (ID: ${user.id})`);

  // 2. Find College
  const college = await prisma.college.findUnique({
    where: { name: targetCollegeName }
  });

  if (!college) {
    console.error(`College '${targetCollegeName}' not found.`);
    return;
  }

  console.log(`Found College: ${college.name} (ID: ${college.id})`);

  // 3. Update User
  await prisma.user.update({
    where: { id: user.id },
    data: { collegeId: college.id }
  });

  console.log(`✅ Successfully updated ${username} to ${targetCollegeName}`);
}

updateUserCollege()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
