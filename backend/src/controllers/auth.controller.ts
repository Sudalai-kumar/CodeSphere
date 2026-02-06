import { Request, Response } from 'express';
import bcrypt from 'bcryptjs'; // Need to install this
import jwt from 'jsonwebtoken'; // Need to install this
import prisma from '../config/db';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

export const register = async (req: Request, res: Response) => {
  try {
    const { username, email, password, collegeId } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Handle College Logic
    let finalCollegeId = null;
    if (collegeId) {
       const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(collegeId);
       
       if (isUuid) {
         // Check if it's a valid ID
         const existingCollege = await prisma.college.findUnique({ where: { id: collegeId } });
         if (existingCollege) {
           finalCollegeId = existingCollege.id;
         } else {
           // Treating as name (happens if it looks like UUID but isn't one we know - edge case)
           const college = await prisma.college.upsert({
             where: { name: collegeId },
             update: {},
             create: { name: collegeId },
           });
           finalCollegeId = college.id;
         }
       } else {
         // It's a name (e.g. "MIT")
         const college = await prisma.college.upsert({
             where: { name: collegeId },
             update: {},
             create: { name: collegeId },
         });
         finalCollegeId = college.id;
       }
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        collegeId: finalCollegeId,
      },
    });

    // Generate Token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    // Fetch college info for response
    const userWithCollege = await prisma.user.findUnique({
      where: { id: user.id },
      include: { college: true }
    });
    
    res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email, college: userWithCollege?.college } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for email:', email);

    // Find user with college
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { college: true }
    });
    console.log('User found:', user ? 'Yes' : 'No');
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate Token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    // Auto-sync on login (background, non-blocking)
    // Only sync if last sync was more than 30 minutes ago
    const linkedProfile = await prisma.linkedProfile.findFirst({
      where: { userId: user.id, platform: 'LEETCODE' }
    });

    if (linkedProfile && linkedProfile.lastSyncedAt) {
      const timeSinceLastSync = Date.now() - new Date(linkedProfile.lastSyncedAt).getTime();
      const autoSyncThreshold = 30 * 60 * 1000; // 30 minutes

      if (timeSinceLastSync > autoSyncThreshold) {
        console.log(`Auto-syncing user ${user.username} on login (last sync: ${Math.floor(timeSinceLastSync / 60000)} min ago)`);
        
        // Import and run sync in background (don't await - don't block login)
        import('../services/sync/sync.service').then(({ syncUserById }) => {
          syncUserById(user.id).catch(err => 
            console.error('Background auto-sync failed:', err)
          );
        });
      }
    }

    res.json({ token, user: { id: user.id, username: user.username, email: user.email, college: user.college } });
  } catch (error) {
    console.error('Login error:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    res.status(500).json({ message: 'Server error' });
  }
};

