import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { getMyProfile, unlinkProfile, getPublicProfile } from '../controllers/profile.controller';

const router = Router();

// Protect all profile routes
router.use(authenticateToken);

router.get('/', getMyProfile);
router.get('/:username', getPublicProfile);
router.delete('/unlink/:profileId', unlinkProfile);

export default router;
