import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, ArrowRight, BookOpen } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

interface College {
  id: string;
  name: string;
  domain: string | null;
}

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    collegeId: '',
  });
  const [colleges, setColleges] = useState<College[]>([]);
  const [collegeSearch, setCollegeSearch] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  // Fetch colleges on mount
  useEffect(() => {
    fetchColleges();
  }, []);

  const fetchColleges = async (search = '') => {
    try {
      const url = search ? `/colleges?search=${search}` : '/colleges';
      const res = await api.get(url);
      setColleges(res.data);
    } catch (err) {
      console.error('Failed to fetch colleges:', err);
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (collegeSearch) {
        fetchColleges(collegeSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [collegeSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/register', formData);
      login(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel"
        style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            width: '48px', height: '48px', 
            background: 'var(--accent-primary)', 
            borderRadius: '12px', 
            margin: '0 auto 1rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <BookOpen color="white" size={24} />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Join CodeSphere</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Level up your coding journey</p>
        </div>

        {error && (
          <div style={{ 
            background: 'rgba(239, 68, 68, 0.1)', 
            color: 'var(--error)', 
            padding: '0.75rem', 
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.875rem'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <input
              type="text"
              placeholder="Username"
              className="input-field"
              value={formData.username}
              onChange={e => setFormData({...formData, username: e.target.value})}
              required
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email Address"
              className="input-field"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              className="input-field"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              required
            />
          </div>
          <div>
            <select
              className="input-field"
              value={formData.collegeId}
              onChange={e => setFormData({...formData, collegeId: e.target.value})}
              required
              style={{
                appearance: 'auto',
                cursor: 'pointer',
                paddingRight: '2rem'
              }}
            >
              <option value="" disabled>Select your college</option>
              {colleges.map(college => (
                <option key={college.id} value={college.id}>
                  {college.name}
                </option>
              ))}
            </select>
            <p style={{ 
              fontSize: '0.75rem', 
              color: 'var(--text-tertiary)', 
              marginTop: '0.5rem' 
            }}>
              {colleges.length} recognized colleges • Can't find yours? <a 
                href="mailto:support@codesphere.com" 
                style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}
              >
                Request to add
              </a>
            </p>
          </div>

          <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
            <UserPlus size={18} />
            Create Account
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--accent-primary)' }}>Log in</Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
