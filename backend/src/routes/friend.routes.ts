import { Router } from 'express';
import { sendFriendRequest, acceptFriendRequest, listFriends } from '../controllers/friend.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/request', sendFriendRequest);
router.post('/accept', acceptFriendRequest);
router.get('/', listFriends);

export default router;
