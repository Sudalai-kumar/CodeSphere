import { Request, Response } from 'express';
import prisma from '../config/db';

/**
 * Get all recognized colleges
 * GET /api/colleges
 */
export const getColleges = async (req: Request, res: Response) => {
  try {
    const { search } = req.query;
    
    const colleges = await prisma.college.findMany({
      where: search
        ? {
            name: {
              contains: search as string,
              mode: 'insensitive'
            }
          }
        : undefined,
      select: {
        id: true,
        name: true,
        domain: true
      },
      orderBy: {
        name: 'asc'
      },
      take: 100 // Limit to 100 results
    });

    res.json(colleges);
  } catch (error) {
    console.error('Get colleges error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
