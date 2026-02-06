const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkFriendship() {
  // 1. Get Ajay ID
  const ajay = await prisma.user.findUnique({ where: { username: 'ajay' } });
  // 2. Get Sudalai ID
  const sudalai = await prisma.user.findUnique({ where: { username: 'sudalai kumar' } });

  console.log('Ajay ID:', ajay?.id);
  console.log('Sudalai ID:', sudalai?.id);

  if (!ajay || !sudalai) return;

  // 3. Check Friendship
  const f = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userId1: ajay.id, userId2: sudalai.id },
        { userId1: sudalai.id, userId2: ajay.id }
      ]
    }
  });

  console.log('Friendship Record:', f);
}

checkFriendship()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
