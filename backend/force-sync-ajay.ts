import prisma from './src/config/db';
import { syncUserLeetCode } from './src/services/sync/sync.service';

async function forceSync() {
  const username = 'ajay';
  console.log(`Finding user ${username}...`);
  
  const user = await prisma.user.findUnique({
    where: { username },
    include: { linkedProfiles: true }
  });

  if (!user) {
    console.error('User not found!');
    return;
  }
  
  const leetCodeProfile = user.linkedProfiles.find((p: any) => p.platform === 'LEETCODE');
  if (!leetCodeProfile) {
     console.error('No LeetCode profile linked!');
     return;
  }

  console.log('Found user:', user.id);
  console.log('Found profile:', leetCodeProfile.id);
  console.log('Starting sync...');

  try {
    const result = await syncUserLeetCode(user.id, leetCodeProfile.id);
    console.log('Sync result:', result);
  } catch (error) {
    console.error('Sync failed:', error);
  }
}

forceSync()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
