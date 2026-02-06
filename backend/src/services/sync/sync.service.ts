import prisma from '../../config/db';
import { getLeetCodeProfile, getLeetCodeSubmissions, getLeetCodeProblemDetails } from '../leetcode/leetcode.service';

interface SyncResult {
  userId: string;
  username: string;
  success: boolean;
  platform: string;
  pointsUpdated?: number;
  error?: string;
}

/**
 * Sync a single user's LeetCode profile
 * Uses hybrid approach:
 * 1. Summary stats from profile for accurate totals
 * 2. Individual problem submissions for time-based filtering
 */
export const syncUserLeetCode = async (userId: string, linkedProfileId: string): Promise<SyncResult> => {
  try {
    // Get the linked profile
    const linkedProfile = await prisma.linkedProfile.findUnique({
      where: { id: linkedProfileId },
      include: { user: true }
    });

    if (!linkedProfile) {
      return {
        userId,
        username: 'Unknown',
        success: false,
        platform: 'LEETCODE',
        error: 'Linked profile not found'
      };
    }

    console.log(`🔄 Syncing ${linkedProfile.user.username} (LeetCode: ${linkedProfile.username})...`);

    // STEP 1: Get summary stats for accurate totals
    const leetCodeUser = await getLeetCodeProfile(linkedProfile.username);
    
    if (!leetCodeUser) {
      return {
        userId,
        username: linkedProfile.user.username,
        success: false,
        platform: 'LEETCODE',
        error: 'Failed to fetch LeetCode profile'
      };
    }

    // Extract accurate total counts from profile
    const stats = leetCodeUser.submitStats.acSubmissionNum;
    const totalEasy = stats.find((s: any) => s.difficulty === 'Easy')?.count || 0;
    const totalMedium = stats.find((s: any) => s.difficulty === 'Medium')?.count || 0;
    const totalHard = stats.find((s: any) => s.difficulty === 'Hard')?.count || 0;
    const totalPoints = (totalEasy * 5) + (totalMedium * 10) + (totalHard * 20);

    console.log(`  Profile Stats: ${totalEasy} Easy, ${totalMedium} Medium, ${totalHard} Hard = ${totalPoints} points`);

    // STEP 2: Fetch ALL submissions for complete filtering (increased limit to 500)
    // This ensures platform/difficulty filters work with the complete dataset
    const submissions = await getLeetCodeSubmissions(linkedProfile.username, 500);
    
    if (submissions && submissions.length > 0) {
      console.log(`  Found ${submissions.length} recent submissions to store`);

      let storedProblems = 0;
      const pointsMap = { Easy: 5, Medium: 10, Hard: 20 };

      // Process each submission for time-based filtering
      for (const submission of submissions) {
        try {
          // Fetch problem details to get difficulty
          const problemDetails = await getLeetCodeProblemDetails(submission.titleSlug);
          
          if (!problemDetails) {
            continue;
          }

          const difficulty = problemDetails.difficulty.toUpperCase();
          const points = pointsMap[problemDetails.difficulty as keyof typeof pointsMap] || 0;

          // Store in SolvedProblems table (upsert to avoid duplicates)
          const problemSlug = submission.titleSlug;
          
          await prisma.solvedProblem.upsert({
            where: {
              userId_platform_problemSlug: {
                userId,
                problemSlug,
                platform: 'LEETCODE'
              }
            },
            update: {
              // Update timestamp if problem was solved again
              solvedAt: new Date(parseInt(submission.timestamp) * 1000),
            },
            create: {
              userId,
              problemSlug,
              title: submission.title,
              difficulty: difficulty as 'EASY' | 'MEDIUM' | 'HARD',
              points,
              platform: 'LEETCODE',
              solvedAt: new Date(parseInt(submission.timestamp) * 1000),
            },
          });
          
          storedProblems++;

          // Small delay to avoid hammering LeetCode API
          await new Promise(resolve => setTimeout(resolve, 100));

        } catch (err) {
          console.error(`  ❌ Error processing ${submission.title}:`, err);
        }
      }

      console.log(`  Stored ${storedProblems} individual problems for time-based filtering`);
    }

    // Process Submission Calendar (for historical counts)
    let dailyStats: any = {};
    if (leetCodeUser.submissionCalendar) {
      try {
        const calendar = JSON.parse(leetCodeUser.submissionCalendar);
        // Convert epoch timestamps to YYYY-MM-DD
        Object.entries(calendar).forEach(([timestamp, count]) => {
          // LeetCode timestamp is in seconds
          const date = new Date(parseInt(timestamp) * 1000).toISOString().split('T')[0];
          // Sum counts if multiple timestamps fall on same day (unlikely but safe)
          dailyStats[date] = (dailyStats[date] || 0) + (count as number);
        });
      } catch (e) {
        console.error('Failed to parse submission calendar', e);
      }
    }

    // STEP 3: Update UserStats with ACCURATE totals from profile
    await prisma.userStats.upsert({
      where: { userId },
      update: {
        easySolved: totalEasy,
        mediumSolved: totalMedium,
        hardSolved: totalHard,
        totalPoints,
        dailyStats: dailyStats as any,
      },
      create: {
        userId,
        easySolved: totalEasy,
        mediumSolved: totalMedium,
        hardSolved: totalHard,
        totalPoints,
        dailyStats: dailyStats as any,
      },
    });

    // Update last synced timestamp and STATS on the LinkedProfile itself
    await prisma.linkedProfile.update({
      where: { id: linkedProfileId },
      data: { 
        lastSyncedAt: new Date(),
        totalPoints,
        easySolved: totalEasy,
        mediumSolved: totalMedium,
        hardSolved: totalHard
      },
    });

    console.log(`✅ Synced ${linkedProfile.user.username}: ${totalPoints} points (${totalEasy}E/${totalMedium}M/${totalHard}H)`);

    return {
      userId,
      username: linkedProfile.user.username,
      success: true,
      platform: 'LEETCODE',
      pointsUpdated: totalPoints
    };

  } catch (error) {
    console.error(`❌ Sync failed for user ${userId}:`, error);
    return {
      userId,
      username: 'Unknown',
      success: false,
      platform: 'LEETCODE',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

/**
 * Sync all users with linked LeetCode profiles
 */
export const syncAllLeetCodeUsers = async (): Promise<SyncResult[]> => {
  console.log('🔄 Starting sync for all LeetCode users...');
  
  try {
    // Get all linked LeetCode profiles
    const linkedProfiles = await prisma.linkedProfile.findMany({
      where: { platform: 'LEETCODE' },
      include: { user: true }
    });

    console.log(`Found ${linkedProfiles.length} LeetCode profiles to sync`);

    // Sync each profile (with a small delay to avoid rate limiting)
    const results: SyncResult[] = [];
    
    for (const profile of linkedProfiles) {
      const result = await syncUserLeetCode(profile.userId, profile.id);
      results.push(result);
      
      // Small delay to be respectful to LeetCode API (500ms between requests)
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    console.log(`\n✅ Sync completed: ${successCount} successful, ${failCount} failed\n`);

    return results;

  } catch (error) {
    console.error('❌ Failed to sync all users:', error);
    throw error;
  }
};

/**
 * Sync a specific user's profile (helpful for on-demand sync)
 */
export const syncUserById = async (userId: string): Promise<SyncResult[]> => {
  try {
    const linkedProfiles = await prisma.linkedProfile.findMany({
      where: { userId, platform: 'LEETCODE' }
    });

    if (linkedProfiles.length === 0) {
      return [{
        userId,
        username: 'Unknown',
        success: false,
        platform: 'LEETCODE',
        error: 'No linked profiles found'
      }];
    }

    const results: SyncResult[] = [];
    for (const profile of linkedProfiles) {
      const result = await syncUserLeetCode(userId, profile.id);
      results.push(result);
    }

    return results;

  } catch (error) {
    console.error(`Failed to sync user ${userId}:`, error);
    throw error;
  }
};
