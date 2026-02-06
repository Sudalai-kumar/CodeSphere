import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Trophy, Code, Calendar, Award, Link as LinkIcon, Trash2, ExternalLink, UserPlus, UserCheck, Clock } from 'lucide-react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

interface ProfileData {
  user: {
    id: string;
    username: string;
    email: string;
    college: { name: string } | null;
    createdAt: string;
  };
  stats: {
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    totalPoints: number;
  };
  linkedProfiles: Array<{
    id: string;
    platform: string;
    username: string;
    lastSyncedAt: string;
  }>;
  rank: {
    current: number;
    total: number;
    percentile: number;
  };
  friendshipStatus?: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIENDS' | 'SELF';
}

const Profile = () => {
  const { username } = useParams<{ username: string }>();
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const [friendActionLoading, setFriendActionLoading] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      // If username param exists, fetch public profile. Otherwise fetch my profile.
      const endpoint = username ? `/profile/${username}` : '/profile';
      const res = await api.get(endpoint);
      setProfile(res.data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUnlink = async (profileId: string) => {
    if (!confirm('Are you sure you want to unlink this profile? Your stats will remain.')) {
      return;
    }

    setUnlinkingId(profileId);
    try {
      await api.delete(`/profile/unlink/${profileId}`);
      await fetchProfile(); // Refresh data
    } catch (error) {
      console.error('Failed to unlink profile:',error);
      alert('Failed to unlink profile');
    } finally {
      setUnlinkingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0', textAlign: 'center' }}>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container" style={{ padding: '2rem 0', textAlign: 'center' }}>
        <p>Profile not found</p>
      </div>
    );
  }

  const { user, stats, linkedProfiles, rank } = profile;
  const totalSolved = stats.easySolved + stats.mediumSolved + stats.hardSolved;

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{ marginBottom: '3rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            fontWeight: 'bold',
            color: 'white'
          }}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{user.username}</h1>
            <p style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {user.college?.name || 'No college'}
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Trophy size={20} color="var(--warning)" />
            <span>Rank #{rank.current} / {rank.total}</span>
          </div>
          <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={20} color="var(--accent-primary)" />
            <span>Top {rank.percentile}%</span>
          </div>
          <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} color="var(--text-tertiary)" />
            <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </motion.header>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Stats Section */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Code size={24} color="var(--accent-secondary)" />
            <h2>Statistics</h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel"
            style={{ padding: '2rem' }}
          >
            {/* Total Points */}
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: 'bold', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {stats.totalPoints}
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Total Points</div>
            </div>

            {/* Problem Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>{stats.easySolved}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Easy</div>
                <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>5 pts each</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--warning)' }}>{stats.mediumSolved}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Medium</div>
                <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>10 pts each</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--error)' }}>{stats.hardSolved}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Hard</div>
                <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>20 pts each</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div style={{ marginTop: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Total Solved</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 'bold' }}>{totalSolved}</span>
              </div>
              <div style={{ background: 'var(--glass-bg)', borderRadius: '999px', height: '8px', overflow: 'hidden' }}>
                <div style={{
                  width: `${Math.min((totalSolved / 100) * 100, 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--success), var(--warning), var(--error))',
                  transition: 'width 0.5s ease'
                }} />
              </div>
            </div>
          </motion.div>
        </section>

        {/* Linked Accounts Section */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <LinkIcon size={24} color="var(--accent-primary)" />
              <h2>Linked Accounts</h2>
            </div>

            {linkedProfiles.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-panel"
                style={{ padding: '2rem', textAlign: 'center' }}
              >
                <LinkIcon size={48} color="var(--text-tertiary)" style={{ margin: '0 auto 1rem' }} />
                <p style={{ color: 'var(--text-secondary)' }}>No accounts linked yet</p>
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                  Link your LeetCode account from the dashboard!
                </p>
              </motion.div>
            ) : (
              linkedProfiles.map((linkedProfile, index) => (
                <motion.div
                  key={linkedProfile.id}
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-panel"
                  style={{ padding: '1.5rem', marginBottom: '1rem', position: 'relative' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                        <div style={{
                          padding: '0.5rem',
                          borderRadius: '8px',
                          background: 'var(--accent-primary)',
                          color: 'white',
                          fontSize: '0.75rem',
                          fontWeight: 'bold'
                        }}>
                          {linkedProfile.platform}
                        </div>
                        <a 
                          href={`https://leetcode.com/${linkedProfile.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ 
                            color: 'var(--text-primary)', 
                            fontWeight: '500', 
                            textDecoration: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          {linkedProfile.username}
                          <ExternalLink size={14} />
                        </a>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        Last synced: {new Date(linkedProfile.lastSyncedAt).toLocaleString()}
                      </p>
                    </div>
                    
                    <button
                      onClick={() => handleUnlink(linkedProfile.id)}
                      disabled={unlinkingId === linkedProfile.id}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '8px',
                        padding: '0.5rem',
                        cursor: unlinkingId === linkedProfile.id ? 'not-allowed' : 'pointer',
                        opacity: unlinkingId === linkedProfile.id ? 0.5 : 1,
                        transition: 'all 0.2s',
                        color: 'var(--error)'
                      }}
                      title="Unlink account"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Profile;
