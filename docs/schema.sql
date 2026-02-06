-- CodeSphere Database Schema (PostgreSQL)

-- Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- For email/password auth
    college_id UUID REFERENCES colleges(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Colleges Table
CREATE TABLE colleges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) UNIQUE NOT NULL,
    domain VARCHAR(100), -- e.g., 'mit.edu' for auto-verification later
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Linked Profiles (for LeetCode, etc.)
CREATE TABLE linked_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL CHECK (platform IN ('LEETCODE', 'CODEFORCES', 'GFG')), -- Extensible
    username VARCHAR(100) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    last_synced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, platform) -- One account per platform per user
);

-- Solved Problems (Raw Activity Log)
CREATE TABLE solved_problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL,
    problem_slug VARCHAR(255) NOT NULL, -- e.g., 'two-sum'
    title VARCHAR(255),
    difficulty VARCHAR(20) CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    solved_at TIMESTAMP WITH TIME ZONE NOT NULL,
    points INT NOT NULL, -- Stored explicitly to allow point system changes without retroactive chaos
    UNIQUE(user_id, platform, problem_slug) -- Prevent duplicate processing
);

-- Points Summary (Aggregated Stats for Performance)
-- Can be re-calculated from solved_problems, but kept for fast read queries (Leaderboards)
CREATE TABLE user_stats (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_points INT DEFAULT 0,
    easy_solved INT DEFAULT 0,
    medium_solved INT DEFAULT 0,
    hard_solved INT DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Friendships
CREATE TABLE friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id1 UUID REFERENCES users(id) ON DELETE CASCADE,
    user_id2 UUID REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'BLOCKED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CHECK (user_id1 < user_id2) -- Ensure unique pair (1,2) describing relationship between 1 and 2
);

-- Indexes for Performance
CREATE INDEX idx_users_college ON users(college_id);
CREATE INDEX idx_solved_problems_user_date ON solved_problems(user_id, solved_at);
CREATE INDEX idx_user_stats_points ON user_stats(total_points DESC);
