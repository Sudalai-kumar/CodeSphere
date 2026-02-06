import { Request, Response } from 'express';
import { syncAllLeetCodeUsers, syncUserById } from '../services/sync/sync.service';

/**
 * Manually trigger sync for all users
 * Endpoint: POST /api/sync
 */
export const syncAll = async (req: Request, res: Response) => {
  try {
    console.log('🔄 Manual sync triggered for all users');
    
    const results = await syncAllLeetCodeUsers();
    
    const summary = {
      total: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results: results.map(r => ({
        username: r.username,
        success: r.success,
        points: r.pointsUpdated,
        error: r.error
      }))
    };

    res.json({
      message: 'Sync completed',
      summary
    });
  } catch (error) {
    console.error('Sync all failed:', error);
    res.status(500).json({ 
      message: 'Sync failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Sync a specific user's profiles
 * Endpoint: POST /api/sync/user/:userId
 */
export const syncUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const prisma = (await import('../config/db')).default;
    
    console.log(`Manual sync requested for user: ${userId}`);
    
    // Check cooldown - don't allow sync if last synced < 5 minutes ago
    const linkedProfile = await prisma.linkedProfile.findFirst({
      where: { userId, platform: 'LEETCODE' }
    });

    if (linkedProfile && linkedProfile.lastSyncedAt) {
      const timeSinceLastSync = Date.now() - new Date(linkedProfile.lastSyncedAt).getTime();
      const cooldownMs = 5 * 60 * 1000; // 5 minutes in milliseconds
      
      if (timeSinceLastSync < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - timeSinceLastSync) / 1000);
        return res.status(429).json({
          message: 'Please wait before syncing again',
          cooldownRemaining: remainingSeconds,
          lastSyncedAt: linkedProfile.lastSyncedAt
        });
      }
    }
    
    const results = await syncUserById(userId);
    
    if (results.length === 0 || !results[0].success) {
      return res.status(404).json({
        message: 'No linked profiles found or sync failed',
        results
      });
    }

    res.json({
      message: 'User synced successfully',
      results,
      nextSyncAvailable: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes from now
    });
  } catch (error) {
    console.error('Sync user failed:', error);
    res.status(500).json({ 
      message: 'Sync failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Get sync status/history
 * Endpoint: GET /api/sync/status
 */
export const getSyncStatus = async (req: Request, res: Response) => {
  try {
    const prisma = (await import('../config/db')).default;
    
    // Get last sync times for all linked profiles
    const profiles = await prisma.linkedProfile.findMany({
      select: {
        id: true,
        platform: true,
        username: true,
        lastSyncedAt: true,
        user: {
          select: {
            username: true
          }
        }
      },
      orderBy: {
        lastSyncedAt: 'desc'
      }
    });

    res.json({
      message: 'Sync status retrieved',
      profiles: profiles.map(p => ({
        platform: p.platform,
        platformUsername: p.username,
        appUsername: p.user.username,
        lastSynced: p.lastSyncedAt,
        timeSinceSync: p.lastSyncedAt 
          ? `${Math.floor((Date.now() - new Date(p.lastSyncedAt).getTime()) / (1000 * 60 * 60))} hours ago`
          : 'Never'
      }))
    });
  } catch (error) {
    console.error('Get sync status failed:', error);
    res.status(500).json({ 
      message: 'Failed to get sync status',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
