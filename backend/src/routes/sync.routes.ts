import { Router } from 'express';
import { syncAll, syncUser, getSyncStatus } from '../controllers/sync.controller';

const router = Router();

// Manual sync endpoints
router.post('/', syncAll);                    // Sync all users
router.post('/user/:userId', syncUser);       // Sync specific user
router.get('/status', getSyncStatus);         // Get sync status

export default router;
