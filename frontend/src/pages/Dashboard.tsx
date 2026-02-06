import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Trophy, Users, Link as LinkIcon, Activity } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [linkUsername, setLinkUsername] = useState('');
  const [linkStatus, setLinkStatus] = useState<{type: 'success' | 'error' | null, message: string}>({ type: null, message: '' });
  
  // Filter states
  const [leaderboardType, setLeaderboardType] = useState<'GLOBAL' | 'COLLEGE' | 'FRIENDS'>('GLOBAL');
  const [timePeriod, setTimePeriod] = useState<'ALL_TIME' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('ALL_TIME');
  const [platform, setPlatform] = useState<'ALL' | 'LEETCODE' | 'CODEFORCES' | 'GFG'>('ALL');
  const [difficulty, setDifficulty] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [userRank, setUserRank] = useState<number | null>(null);
  
  // Sync states
  const [syncStatus, setSyncStatus] = useState<{type: 'success' | 'error' | 'loading' | null, message: string}>({ type: null, message: '' });
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [syncStatusLoading, setSyncStatusLoading] = useState(true);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      let url = `/leaderboard?type=${leaderboardType}&period=${timePeriod}`;
      
      // Add collegeId if filtering by college
      if (leaderboardType === 'COLLEGE' && user?.college?.id) {
        url += `&collegeId=${user.college.id}`;
      }
      
      // Add userId if filtering by friends
      if (leaderboardType === 'FRIENDS' && user?.id) {
        url += `&userId=${user.id}`;
      }
      
      // Add platform filter if not 'ALL'
      if (platform !== 'ALL') {
        url += `&platform=${platform}`;
      }
      
      // Add difficulty filter if not 'ALL'
      if (difficulty !== 'ALL') {
        url += `&difficulty=${difficulty}`;
      }
      
      const res = await api.get(url);
      setLeaderboard(res.data);
      
      // Calculate user's rank - handle both UserStats and dynamic query formats
      if (user?.id && res.data.length > 0) {
        const rankIndex = res.data.findIndex((entry: any) => 
          entry.userId === user.id || entry.user?.id === user.id
        );
        setUserRank(rankIndex !== -1 ? rankIndex + 1 : null);
      } else {
        setUserRank(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [leaderboardType, timePeriod, platform, difficulty, user?.id]);

  // Fetch sync status only when user is available
  useEffect(() => {
    if (user?.username) {
      fetchSyncStatus();
    }
  }, [user?.username]);

  // Cooldown timer
  useEffect(() => {
    if (cooldownRemaining > 0) {
      const timer = setTimeout(() => {
        setCooldownRemaining(cooldownRemaining - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldownRemaining]);

  const fetchSyncStatus = async () => {
    try {
      const res = await api.get('/sync/status');
      const myProfile = res.data.profiles.find((p: any) => p.appUsername === user?.username);
      if (myProfile && myProfile.lastSynced) {
        setLastSyncTime(myProfile.lastSynced);
        
        // Calculate cooldown based on last sync time
        const lastSync = new Date(myProfile.lastSynced).getTime();
        const now = Date.now();
        const timeSinceSync = now - lastSync;
        const cooldownMs = 5 * 60 * 1000; // 5 minutes
        
        if (timeSinceSync < cooldownMs) {
          const remainingSeconds = Math.ceil((cooldownMs - timeSinceSync) / 1000);
          setCooldownRemaining(remainingSeconds);
        }
      }
    } catch (e) {
      console.error('Failed to fetch sync status:', e);
    } finally {
      setSyncStatusLoading(false); // Done checking - button can now be enabled if no cooldown
    }
  };

  const handleSync = async () => {
    if (!user?.id) return;
    
    setSyncStatus({ type: 'loading', message: 'Syncing your stats...' });
    setLoading(true); // Show loading on leaderboard too
    
    try {
      const res = await api.post(`/sync/user/${user.id}`);
      setSyncStatus({ type: 'success', message: 'Stats synced successfully!' });
      setCooldownRemaining(300); // 5 minutes = 300 seconds
      setLastSyncTime(new Date().toISOString());
      
      // Force refresh leaderboard immediately
      await fetchLeaderboard();
      setLoading(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setSyncStatus({ type: null, message: '' }), 3000);
    } catch (e: any) {
      setLoading(false);
      if (e.response?.status === 429) {
        // Cooldown error
        const remaining = e.response.data.cooldownRemaining;
        setCooldownRemaining(remaining);
        setSyncStatus({ type: 'error', message: `Please wait ${Math.ceil(remaining / 60)} minutes before syncing again` });
      } else {
        setSyncStatus({ type: 'error', message: e.response?.data?.message || 'Sync failed' });
      }
      
      setTimeout(() => setSyncStatus({ type: null, message: '' }), 4000);
    }
  };

  const handleLink = async () => {
    if (!linkUsername) return;
    setLinkStatus({ type: null, message: '' });
    try {
      await api.post('/users/link-platform', {
        username: linkUsername,
        platform: 'LEETCODE',
      });
      setLinkStatus({ type: 'success', message: 'Profile linked successfully!' });
      setLinkUsername('');
      fetchLeaderboard(); // Refresh stats
    } catch (e: any) {
      setLinkStatus({ type: 'error', message: e.response?.data?.message || 'Error linking profile' });
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
        <div>
           <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Dashboard</h1>
           <p style={{ color: 'var(--text-secondary)' }}>Welcome back, <span style={{ color: 'var(--accent-primary)' }}>{user?.username}</span></p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
           <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trophy size={18} color="var(--warning)" />
              <span>Rank {userRank ? `#${userRank}` : '#--'}</span>
           </div>
        </div>
      </header>

      <div className="dashboard-grid">
        {/* Main Column: Leaderboard */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
             <Trophy size={24} color="var(--accent-secondary)" />
             <h2>Top Solvers</h2>
          </div>
          
          {/* Comprehensive Filter System */}
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '1rem', 
            marginBottom: '1.5rem',
            padding: '1rem',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            borderRadius: '12px'
          }}>
            
            {/* Row 1: Type Filter Tabs */}
            <div>
              <label style={{ 
                display: 'block', 
                fontSize: '0.75rem', 
                color: 'var(--text-tertiary)', 
                marginBottom: '0.5rem',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Leaderboard Type
              </label>
              <div style={{
                display: 'flex',
                gap: '0.5rem',
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: '10px',
                padding: '0.25rem'
              }}>
                <button
                  onClick={() => setLeaderboardType('GLOBAL')}
                  style={{
                    flex: 1,
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: leaderboardType === 'GLOBAL' ? 'var(--accent-primary)' : 'transparent',
                    color: leaderboardType === 'GLOBAL' ? 'white' : 'var(--text-secondary)',
                    fontWeight: leaderboardType === 'GLOBAL' ? '600' : '400',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontSize: '0.875rem'
                  }}
                >
                  🌍 Global
                </button>
                <button
                  onClick={() => setLeaderboardType('COLLEGE')}
                  disabled={!user?.college}
                  style={{
                    flex: 1,
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: leaderboardType === 'COLLEGE' ? 'var(--accent-primary)' : 'transparent',
                    color: leaderboardType === 'COLLEGE' ? 'white' : 'var(--text-secondary)',
                    fontWeight: leaderboardType === 'COLLEGE' ? '600' : '400',
                    cursor: user?.college ? 'pointer' : 'not-allowed',
                    opacity: user?.college ? 1 : 0.5,
                    transition: 'all 0.2s',
                    fontSize: '0.875rem'
                  }}
                >
                  🏫 College
                </button>
                <button
                  onClick={() => setLeaderboardType('FRIENDS')}
                  style={{
                    flex: 1,
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: leaderboardType === 'FRIENDS' ? 'var(--accent-primary)' : 'transparent',
                    color: leaderboardType === 'FRIENDS' ? 'white' : 'var(--text-secondary)',
                    fontWeight: leaderboardType === 'FRIENDS' ? '600' : '400',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontSize: '0.875rem'
                  }}
                >
                  👥 Friends
                </button>
              </div>
            </div>

            {/* Row 2: Time Period & Platform & Difficulty */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              
              {/* Time Period */}
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.75rem', 
                  color: 'var(--text-tertiary)', 
                  marginBottom: '0.5rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Time Period
                </label>
                <select
                  value={timePeriod}
                  onChange={(e) => setTimePeriod(e.target.value as any)}
                  className="input-field"
                  style={{
                    padding: '0.625rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL_TIME">⏰ All-Time</option>
                  <option value="DAILY">📅 Today</option>
                  <option value="WEEKLY">📆 This Week</option>
                  <option value="MONTHLY">🗓️ This Month</option>
                  <option value="YEARLY">📊 This Year</option>
                </select>
              </div>

              {/* Platform Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.75rem', 
                  color: 'var(--text-tertiary)', 
                  marginBottom: '0.5rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as any)}
                  className="input-field"
                  style={{
                    padding: '0.625rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">🎯 All Platforms</option>
                  <option value="LEETCODE">💻 LeetCode</option>
                  <option value="CODEFORCES">🏆 Codeforces</option>
                  <option value="GFG">📚 GFG</option>
                </select>
              </div>

              {/* Difficulty Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.75rem', 
                  color: 'var(--text-tertiary)', 
                  marginBottom: '0.5rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="input-field"
                  style={{
                    padding: '0.625rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">💪 All Levels</option>
                  <option value="EASY">🟢 Easy</option>
                  <option value="MEDIUM">🟡 Medium</option>
                  <option value="HARD">🔴 Hard</option>
                </select>
              </div>
            </div>
          </div>
          
          
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                  <th style={{ padding: '1rem', width: '80px' }}>Rank</th>
                  <th style={{ padding: '1rem' }}>User</th>
                  <th style={{ padding: '1rem' }}>College</th>
                  <th style={{ padding: '1rem', textAlign: 'center', width: '70px' }}>🟢</th>
                  <th style={{ padding: '1rem', textAlign: 'center', width: '70px' }}>🟡</th>
                  <th style={{ padding: '1rem', textAlign: 'center', width: '70px' }}>🔴</th>
                  <th style={{ padding: '1rem', textAlign: 'right', width: '100px' }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                    <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center' }}>⏳ Loading...</td></tr>
                ) : leaderboard.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <div>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                        <div>No solvers found for this period</div>
                        <div style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Try adjusting your filters</div>
                      </div>
                    </td></tr>
                ) : leaderboard.map((entry: any, index) => {
                  const isCurrentUser = entry.userId === user?.id;
                  return (
                    <tr 
                      key={index} 
                      style={{ 
                        borderBottom: '1px solid var(--glass-border)',
                        background: isCurrentUser ? 'linear-gradient(90deg, rgba(139, 92, 246, 0.1) 0%, transparent 100%)' : 'transparent',
                        borderLeft: isCurrentUser ? '3px solid var(--accent-primary)' : '3px solid transparent'
                      }}
                    >
                      <td style={{ padding: '1rem', fontWeight: isCurrentUser ? 600 : 400 }}>
                         {index + 1 === 1 ? '🥇' : index + 1 === 2 ? '🥈' : index + 1 === 3 ? '🥉' : `#${index+1}`}
                      </td>
                      <td style={{ padding: '1rem', fontWeight: isCurrentUser ? 600 : 500 }}>
                        <Link 
                          to={`/profile/${entry.user?.username}`} 
                          style={{ 
                            color: isCurrentUser ? 'var(--accent-primary)' : 'inherit',
                            textDecoration: 'none',
                            transition: 'color 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent-primary)'}
                          onMouseLeave={(e) => e.currentTarget.style.color = isCurrentUser ? 'var(--accent-primary)' : 'inherit'}
                        >
                          {entry.user?.username}
                          {isCurrentUser && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>( YOU)</span>}
                        </Link>
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                        {entry.user?.college?.name || '-'}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {entry.easySolved || 0}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {entry.mediumSolved || 0}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {entry.hardSolved || 0}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: isCurrentUser ? 'var(--accent-primary)' : 'inherit' }}>
                          {entry.totalPoints}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        </section>

        {/* Sidebar: Actions */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
           {/* Sync My Stats Panel */}
           <motion.div 
             className="glass-panel" style={{ padding: '1.5rem' }}
             initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
           >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                 <Activity size={20} color="var(--text-tertiary)" />
                 <h3>Sync My Stats</h3>
              </div>
              
              <button 
                className="btn-primary" 
                onClick={handleSync}
                disabled={syncStatusLoading || syncStatus.type === 'loading' || cooldownRemaining > 0}
                style={{ 
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  opacity: (syncStatusLoading || syncStatus.type === 'loading' || cooldownRemaining > 0) ? 0.5 : 1,
                  cursor: (syncStatusLoading || syncStatus.type === 'loading' || cooldownRemaining > 0) ? 'not-allowed' : 'pointer'
                }}
              >
                {syncStatusLoading ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      style={{
                        width: '18px',
                        height: '18px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: 'white',
                        borderRadius: '50%'
                      }}
                    />
                    Checking...
                  </>
                ) : syncStatus.type === 'loading' ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      style={{
                        width: '18px',
                        height: '18px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: 'white',
                        borderRadius: '50%'
                      }}
                    />
                    Syncing...
                  </>
                ) : cooldownRemaining > 0 ? (
                  <>
                    ⏳ Wait {Math.floor(cooldownRemaining / 60)}:{(cooldownRemaining % 60).toString().padStart(2, '0')}
                  </>
                ) : (
                  <>
                    <Activity size={18} />
                    Sync Now
                  </>
                )}
              </button>

              {syncStatus.message && (
                <div style={{ 
                  marginTop: '1rem', 
                  fontSize: '0.875rem', 
                  color: syncStatus.type === 'success' ? 'var(--success)' : syncStatus.type === 'error' ? 'var(--error)' : 'var(--text-secondary)',
                  padding: '0.75rem',
                  background: syncStatus.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : syncStatus.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                  borderRadius: '8px',
                  border: `1px solid ${syncStatus.type === 'success' ? 'var(--success)' : syncStatus.type === 'error' ? 'var(--error)' : 'transparent'}`
                }}>
                  {syncStatus.message}
                </div>
              )}

              {lastSyncTime && (
                <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  Last synced: {new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}

              <p style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                Updates your LeetCode stats. Auto-syncs on login & every 6 hours.
              </p>
           </motion.div>

           {/* Link Profiles Panel */}
           <motion.div 
             className="glass-panel" style={{ padding: '1.5rem' }}
             initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
             transition={{ delay: 0.1 }}
           >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                 <LinkIcon size={20} color="var(--text-tertiary)" />
                 <h3>Link Profiles</h3>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                 <input 
                   className="input-field" 
                   placeholder="LeetCode Username" 
                   value={linkUsername}
                   onChange={e => setLinkUsername(e.target.value)}
                 />
                 <button className="btn-primary" onClick={handleLink} style={{ padding: '0.75rem' }}>
                   <ArrowRight size={18} />
                 </button>
              </div>
              {linkStatus.message && (
                <div style={{ 
                  marginTop: '1rem', 
                  fontSize: '0.875rem', 
                  color: linkStatus.type === 'success' ? 'var(--success)' : 'var(--error)',
                  padding: '0.5rem',
                  background: linkStatus.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  borderRadius: '6px'
                }}>
                  {linkStatus.message}
                </div>
              )}
              <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                Link your account to sync stats daily.
              </p>
           </motion.div>

           <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                 <Users size={20} color="var(--text-tertiary)" />
                 <h3>Friends</h3>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                 Feature coming soon. Add friends to compete directly!
              </div>
           </div>
        </aside>
      </div>
    </div>
  );
};

// Simple ArrowRight icon placeholder since I missed importing it in the component but used it
const ArrowRight = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="5" y1="12" x2="19" y2="12"></line>
        <polyline points="12 5 19 12 12 19"></polyline>
    </svg>
);

export default Dashboard;
