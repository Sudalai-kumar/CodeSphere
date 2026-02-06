const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testSocial() {
  try {
    const timestamp = Date.now();
    // 1. Create User A
    const userARes = await axios.post(`${API_URL}/auth/register`, {
      username: 'Alice_' + timestamp,
      email: 'alice_' + timestamp + '@test.com',
      password: 'password123',
    });
    const userA = userARes.data.user;
    console.log('✅ Created User A:', userA.username);

    // 2. Create User B
    const userBRes = await axios.post(`${API_URL}/auth/register`, {
      username: 'Bob_' + timestamp,
      email: 'bob_' + timestamp + '@test.com',
      password: 'password123',
    });
    const userB = userBRes.data.user;
    console.log('✅ Created User B:', userB.username);

    // 3. User A sends Friend Request to User B
    await axios.post(`${API_URL}/friends/request`, {
      userId: userA.id,
      targetUserId: userB.id
    });
    console.log('✅ Friend Request Sent (A -> B)');

    // 4. User B Accepts
    await axios.post(`${API_URL}/friends/accept`, {
      userId: userB.id,
      requesterId: userA.id
    });
    console.log('✅ Friend Request Accepted (B accepts A)');

    // 5. Verify Friends List
    const friendsRes = await axios.get(`${API_URL}/friends?userId=${userA.id}`);
    const friends = friendsRes.data;
    if (friends.some(f => f.id === userB.id)) {
        console.log('✅ User A has User B in friends list.');
    } else {
        console.error('❌ User B NOT found in User A friends list.');
    }

    // 6. Link Stats (Simulate A having points)
    // We link a known heavy LeetCode user for A, and a lighter one (or none) for B.
    await axios.post(`${API_URL}/users/link-platform`, {
        userId: userA.id,
        platform: 'LEETCODE',
        username: 'neal_wu' // High points
    });
    console.log('✅ Linked neal_wu to Alice');

    // 7. Check Global Leaderboard
    const lbGlobalRes = await axios.get(`${API_URL}/leaderboard?type=GLOBAL`);
    console.log('✅ Global Leaderboard Top Entry:', lbGlobalRes.data[0]?.user?.username, lbGlobalRes.data[0]?.totalPoints);

    // 8. Check Friends Leaderboard for B
    const lbFriendsRes = await axios.get(`${API_URL}/leaderboard?type=FRIENDS&userId=${userB.id}`);
    const topFriend = lbFriendsRes.data[0];
    if (topFriend && topFriend.user.username === userA.username) {
        console.log('✅ Friends Leaderboard: Alice is visible to Bob.');
    } else {
        console.log('❌ Friends Leaderboard check failed. Top:', topFriend);
    }

  } catch (e) {
    console.error('❌ Error:', e.response ? e.response.data : e.message);
  }
}

testSocial();
