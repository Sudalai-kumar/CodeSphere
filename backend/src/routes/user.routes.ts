import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { linkPlatform } from '../controllers/user.controller';

const router = Router();

// Protect all user routes with authentication
router.use(authenticateToken);

router.post('/link-platform', linkPlatform);

export default router;
