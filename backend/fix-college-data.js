const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixCollegeData() {
  const badCollegeId = '95028272-71f5-4c6f-8427-08128ee11d1b';
  const realCollegeId = 'f6ee2d77-32c8-4101-882c-a350960fdb6a';

  console.log('Fixing college data...');

  // 1. Move users from Bad College to Real College
  const result = await prisma.user.updateMany({
    where: { collegeId: badCollegeId },
    data: { collegeId: realCollegeId }
  });

  console.log(`Moved ${result.count} users to Madras Institute of Technology.`);

  // 2. Delete the Bad College
  try {
    await prisma.college.delete({
      where: { id: badCollegeId }
    });
    console.log('Deleted garbage college record.');
  } catch (e) {
    console.error('Failed to delete bad college (might have other dependencies):', e.message);
  }
}

fixCollegeData()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
