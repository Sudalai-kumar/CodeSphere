import { Request, Response } from 'express';
import prisma from '../config/db';
import { getOrderedIds } from './friend.controller';

export const getLeaderboard = async (req: Request, res: Response) => {
  const { 
    type = 'GLOBAL', 
    period = 'ALL_TIME', 
    userId, 
    page = 1, 
    limit = 20,
    platform, // NEW: 'LEETCODE' | 'CODEFORCES' | 'GFG' | undefined (all)
    difficulty, // NEW: 'EASY' | 'MEDIUM' | 'HARD' | undefined (all)
    year, // NEW: for yearly period
    startDate, // NEW: for custom range
    endDate // NEW: for custom range
  } = req.query;
  
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  let dateFilter: any = {};
  let platformFilter: any = {};
  let difficultyFilter: any = {};
  
  // Time period filters - use fresh Date objects to avoid mutation
  if (period === 'DAILY') {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    dateFilter = { solvedAt: { gte: startOfToday } };
  } else if (period === 'WEEKLY') {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0, 0);
    dateFilter = { solvedAt: { gte: startOfWeek } };
  } else if (period === 'MONTHLY') {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    dateFilter = { solvedAt: { gte: startOfMonth } };
  } else if (period === 'YEARLY') {
    const now = new Date();
    const targetYear = year ? parseInt(year as string) : now.getFullYear();
    const startOfYear = new Date(targetYear, 0, 1, 0, 0, 0, 0);
    const endOfYear = new Date(targetYear + 1, 0, 1, 0, 0, 0, 0);
    dateFilter = { solvedAt: { gte: startOfYear, lt: endOfYear } };
  } else if (period === 'CUSTOM' && startDate) {
    dateFilter = { 
      solvedAt: { 
        gte: new Date(startDate as string),
        ...(endDate ? { lte: new Date(endDate as string) } : {})
      } 
    };
  }
  
  // Platform filter
  if (platform) {
    platformFilter = { platform: platform as string };
  }
  
  // Difficulty filter
  if (difficulty) {
    difficultyFilter = { difficulty: difficulty as string };
  }

  try {
    // STRATEGY:
    // ALL_TIME -> Use pre-computed UserStats (Fast, Accurate Total 970pts)
    // PERIOD -> Use SolvedProblems aggregation (Accurate for Recent Activity, but limited history)

    // 1. Build User Filter (College/Friends) - MOVED TO TOP
    let userFilter: any = {};
    if (type === 'COLLEGE') {
        const { collegeId } = req.query;
        if (!collegeId) return res.status(400).json({ message: 'collegeId required' });
        const users = await prisma.user.findMany({ where: { collegeId: collegeId as string }, select: { id: true } });
        userFilter = { userId: { in: users.map(u => u.id) } };
    } else if (type === 'FRIENDS' && userId) {
        const friends = await prisma.friendship.findMany({
            where: { OR: [{ userId1: userId as string }, { userId2: userId as string }], status: 'ACCEPTED' }
        });
        const ids = friends.map((f: any) => f.userId1 === userId ? f.userId2 : f.userId1);
        ids.push(userId as string);
        userFilter = { userId: { in: ids } };
    }

    if (period === 'ALL_TIME') {
      
      // Determine Sorting Logic based on Difficulty
      let orderBy: any = { totalPoints: 'desc' };
      if (difficulty === 'EASY') orderBy = { easySolved: 'desc' };
      else if (difficulty === 'MEDIUM') orderBy = { mediumSolved: 'desc' };
      else if (difficulty === 'HARD') orderBy = { hardSolved: 'desc' };

      // If filtering by Platform, we must query LinkedProfile
      if (platform) {
         const profiles = await prisma.linkedProfile.findMany({
            where: { 
               platform: platform as any,
               ...userFilter // APPLY USER FILTER
            },
            orderBy: orderBy, // APPLY DYNAMIC SORT
            skip,
            take,
            include: { user: { select: { username: true, college: true } } }
         });
         
         const leaderboard = profiles.map(p => ({
            userId: p.userId,
            totalPoints: p.totalPoints,
            easySolved: p.easySolved,
            mediumSolved: p.mediumSolved,
            hardSolved: p.hardSolved,
            user: p.user
         }));
         return res.json(leaderboard);
      }

      // Default Global All-Time
      const leaderboard = await prisma.userStats.findMany({
        where: userFilter, // APPLY USER FILTER
        orderBy: orderBy, // APPLY DYNAMIC SORT
        skip,
        take,
        include: { user: { select: { username: true, college: true } } },
      });
      return res.json(leaderboard);
    } 
    
    // Dynamic aggregation for time periods (WEEKLY, MONTHLY)
    
    // 2. Determine Date Filter

    // 3. Aggregate Points from SolvedProblems (Real Data)
    const aggregations = await prisma.solvedProblem.groupBy({
        by: ['userId'],
        _sum: { points: true },
        where: {
            ...dateFilter,
            ...platformFilter,
            ...difficultyFilter,
            ...userFilter
        },
        orderBy: { _sum: { points: 'desc' } },
        skip,
        take
    });

    // 4. Enrich results
    const enriched = await Promise.all(aggregations.map(async (entry: any) => {
        const user = await prisma.user.findUnique({
            where: { id: entry.userId },
            select: { username: true, college: true }
        });

        // Get breakdown
        const breakdown = await prisma.solvedProblem.groupBy({
            by: ['difficulty'],
            _count: { difficulty: true },
            where: {
                userId: entry.userId,
                ...dateFilter,
                ...platformFilter
            }
        });

        const easy = breakdown.find(d => d.difficulty === 'EASY')?._count.difficulty || 0;
        const medium = breakdown.find(d => d.difficulty === 'MEDIUM')?._count.difficulty || 0;
        const hard = breakdown.find(d => d.difficulty === 'HARD')?._count.difficulty || 0;

        return {
            userId: entry.userId,
            totalPoints: entry._sum.points || 0,
            easySolved: easy,
            mediumSolved: medium,
            hardSolved: hard,
            user
        };
    }));

    return res.json(enriched);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
