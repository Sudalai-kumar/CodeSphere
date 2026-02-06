import { Request, Response } from 'express';
import prisma from '../config/db';

/**
 * Get current user's profile with stats and linked accounts
 * GET /api/profile
 */
export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Fetch user with all related data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        college: true,
        stats: true,
        linkedProfiles: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's rank
    const usersAbove = await prisma.userStats.count({
      where: {
        totalPoints: {
          gt: user.stats?.totalPoints || 0
        }
      }
    });
    const rank = usersAbove + 1;

    // Get total users count
    const totalUsers = await prisma.user.count();

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        college: user.college,
        createdAt: user.createdAt
      },
      stats: user.stats || {
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        totalPoints: 0
      },
      linkedProfiles: user.linkedProfiles,
      rank: {
        current: rank,
        total: totalUsers,
        percentile: totalUsers > 0 ? Math.round((1 - (rank - 1) / totalUsers) * 100) : 0
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Unlink a platform profile
 * DELETE /api/profile/unlink/:profileId
 */
export const unlinkProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const { profileId } = req.params;

    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Verify the profile belongs to this user
    const profile = await prisma.linkedProfile.findFirst({
      where: {
        id: profileId,
        userId: userId
      }
    });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found or unauthorized' });
    }

    // Delete the linked profile
    await prisma.linkedProfile.delete({
      where: { id: profileId }
    });

    // Note: Stats remain - user keeps the points they earned
    // Alternative: Reset stats if no profiles linked
    // For now, keeping stats even after unlinking

    res.json({ message: 'Profile unlinked successfully' });
  } catch (error) {
    console.error('Unlink profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get public profile by username
 * GET /api/profile/:username
 */
export const getPublicProfile = async (req: Request, res: Response) => {
  try {
    const currentUserId = req.userId; // From auth middleware
    const { username } = req.params;

    // Fetch target user
    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        college: true,
        stats: true,
        linkedProfiles: {
          orderBy: { createdAt: 'desc' },
          select: {  // Don't expose sensitive info if any
             platform: true,
             username: true,
             lastSyncedAt: true,
             isVerified: true,
             totalPoints: true // Show platform stats
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Determine friendship status
    let friendshipStatus = 'NONE'; // NONE, PENDING_SENT, PENDING_RECEIVED, FRIENDS, SELF
    
    if (currentUserId) {
       if (currentUserId === user.id) {
          friendshipStatus = 'SELF';
       } else {
          // Check friendship
          const friendship = await prisma.friendship.findFirst({
             where: {
                OR: [
                   { userId1: currentUserId, userId2: user.id },
                   { userId1: user.id, userId2: currentUserId }
                ]
             }
          });

          if (friendship) {
             if (friendship.status === 'ACCEPTED') {
                friendshipStatus = 'FRIENDS';
             } else if (friendship.status === 'PENDING') {
                friendshipStatus = friendship.userId1 === currentUserId ? 'PENDING_SENT' : 'PENDING_RECEIVED';
             }
          }
       }
    }

    // Get Rank
    const usersAbove = await prisma.userStats.count({
      where: { totalPoints: { gt: user.stats?.totalPoints || 0 } }
    });
    const rank = usersAbove + 1;
    const totalUsers = await prisma.user.count();

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email, // Maybe hide email for strangers? User didn't specify. Keeping for now.
        college: user.college,
        createdAt: user.createdAt
      },
      stats: user.stats || {
        easySolved: 0, mediumSolved: 0, hardSolved: 0, totalPoints: 0
      },
      linkedProfiles: user.linkedProfiles,
      rank: {
        current: rank,
        total: totalUsers,
        percentile: totalUsers > 0 ? Math.round((1 - (rank - 1) / totalUsers) * 100) : 0
      },
      friendshipStatus
    });

  } catch (error) {
    console.error('Get public profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
