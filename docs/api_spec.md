# CodeSphere API Specification

## Authentication

### POST /api/auth/register
Register a new user.
**Request:**
```json
{
  "username": "john_doe",
  "email": "john@college.edu",
  "password": "securepassword123",
  "collegeId": "uuid-of-college"
}
```
**Response:** `201 Created` - Returns JWT token and User object.

### POST /api/auth/login
Login existing user.
**Request:**
```json
{
  "email": "john@college.edu",
  "password": "securepassword123"
}
```
**Response:** `200 OK` - Returns JWT token.

---

## User Profile & Integration

### GET /api/users/me
Get current user's profile and stats.
**Response:**
```json
{
  "id": "uuid",
  "username": "john_doe",
  "stats": {
    "totalPoints": 120,
    "easy": 10,
    "medium": 5,
    "hard": 1
  },
  "linkedProfiles": [
    { "platform": "LEETCODE", "username": "leetcode_john", "lastSynced": "2023-10-27T10:00:00Z" }
  ]
}
```

### POST /api/users/link-platform
Link an external coding profile.
**Request:**
```json
{
  "platform": "LEETCODE",
  "username": "leetcode_handle"
}
```
**Response:** `200 OK` - Triggering sync job in background.

---

## Leaderboards

### GET /api/leaderboard
Fetch leaderboard data.
**Query Params:**
- `type`: `FRIENDS` | `COLLEGE` | `GLOBAL`
- `period`: `DAILY` | `WEEKLY` | `MONTHLY` | `ALL_TIME`
- `page`: `1` (default)
- `limit`: `20` (default)

**Response:**
```json
[
  {
    "rank": 1,
    "username": "jane_smith",
    "points": 500,
    "college": "MIT"
  },
  ...
]
```

---

## Friends

### POST /api/friends/request
Send a friend request.
**Request:**
```json
{
  "targetUserId": "uuid"
}
```

### PUT /api/friends/request/:requestId
Accept or reject a request.
**Request:**
```json
{
  "action": "ACCEPT" // or "REJECT"
}
```
