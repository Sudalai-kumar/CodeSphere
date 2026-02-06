import { Request, Response } from 'express';
import prisma from '../config/db';
import { getLeetCodeProfile } from '../services/leetcode/leetcode.service';

export const linkPlatform = async (req: Request, res: Response) => {
  const { platform, username } = req.body;
  const userId = req.userId; // From auth middleware

  if (!userId) {
    return res.status(401).json({ message: 'User not authenticated' });
  }

  if (platform !== 'LEETCODE') {
    return res.status(400).json({ message: 'Only LeetCode is supported currently' });
  }

  try {
    // 1. Verify LeetCode Profile
    const leetCodeUser = await getLeetCodeProfile(username);
    if (!leetCodeUser) {
      return res.status(404).json({ message: 'LeetCode profile not found' });
    }

    // 2. Check if already linked
    const existing = await prisma.linkedProfile.findFirst({
      where: { platform, username },
    });
    if (existing) {
      return res.status(409).json({ message: 'This LeetCode account is already linked to a user' });
    }

    // 3. Link Profile
    const linkedProfile = await prisma.linkedProfile.create({
      data: {
        userId,
        platform,
        username: leetCodeUser.username,
        isVerified: true, // Auto-verified for now since we fetched it
        lastSyncedAt: new Date(),
      },
    });

    // 4. Initial Sync (Update Stats)
    // We can do this async or sync. For MVP, sync is fine.
    const stats = leetCodeUser.submitStats.acSubmissionNum;
    const easy = stats.find((s: any) => s.difficulty === 'Easy')?.count || 0;
    const medium = stats.find((s: any) => s.difficulty === 'Medium')?.count || 0;
    const hard = stats.find((s: any) => s.difficulty === 'Hard')?.count || 0;
    const totalPoints = (easy * 5) + (medium * 10) + (hard * 20);

    await prisma.userStats.upsert({
      where: { userId },
      update: {
        easySolved: easy,
        mediumSolved: medium,
        hardSolved: hard,
        totalPoints,
      },
      create: {
        userId,
        easySolved: easy,
        mediumSolved: medium,
        hardSolved: hard,
        totalPoints,
      },
    });

    res.json({ message: 'Profile linked successfully', linkedProfile });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
