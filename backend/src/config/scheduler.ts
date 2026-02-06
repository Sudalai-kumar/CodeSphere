import cron from 'node-cron';
import { syncAllLeetCodeUsers } from '../services/sync/sync.service';

/**
 * Schedule automatic daily sync at 2 AM
 * Cron expression: '0 2 * * *' means "At 02:00 every day"
 */
export const startSyncScheduler = () => {
  // Sync every 6 hours to keep leaderboard fresh
  const task = cron.schedule('0 */6 * * *', async () => {
    console.log('\n[CRON] Starting scheduled 6-hour background sync...');
    try {
      const results = await syncAllLeetCodeUsers();
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      console.log(`[CRON] Background sync completed: ${successCount} successful, ${failCount} failed\n`);
    } catch (error) {
      console.error('[CRON] Background sync failed:', error);
    }
  }, {
    timezone: "Asia/Kolkata" // Indian Standard Time - adjust to your timezone
  });

  console.log('Sync scheduler started - Background sync every 6 hours');

  // Optional: Sync every 6 hours instead (more frequent)
  // Uncomment below and comment out the daily sync above if you prefer
  // cron.schedule('0 */6 * * *', async () => {
  //   console.log('[CRON] Starting scheduled 6-hour sync...');
  //   try {
  //     const results = await syncAllLeetCodeUsers();
  //     const successCount = results.filter(r => r.success).length;
  //     console.log(`[CRON] 6-hour sync completed: ${successCount} users synced`);
  //   } catch (error) {
  //     console.error('[CRON] 6-hour sync failed:', error);
  //   }
  // }, {
  //   scheduled: true,
  //   timezone: "Asia/Kolkata"
  // });
};

