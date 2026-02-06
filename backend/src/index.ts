import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import friendRoutes from './routes/friend.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import syncRoutes from './routes/sync.routes';
import profileRoutes from './routes/profile.routes';
import collegeRoutes from './routes/college.routes';
import { startSyncScheduler } from './config/scheduler';

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/colleges', collegeRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'CodeSphere Backend is running' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  
  // Start the automatic sync scheduler
  startSyncScheduler();
});

