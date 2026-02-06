const axios = require('axios');

async function verifyLeetCodeStats() {
  const username = 'sudalaikumar995';
  const LEETCODE_API_URL = 'https://leetcode.com/graphql';
  
  const query = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        submitStats: submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
          }
        }
      }
    }
  `;
  
  try {
    console.log(`\nFetching LIVE data from LeetCode for: ${username}...\n`);
    
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { username },
    });
    
    if (response.data.errors) {
      console.log('Error fetching from LeetCode:', response.data.errors);
      return;
    }
    
    const user = response.data.data.matchedUser;
    
    if (!user) {
      console.log('User not found on LeetCode');
      return;
    }
    
    const stats = user.submitStats.acSubmissionNum;
    const easy = stats.find(s => s.difficulty === 'Easy')?.count || 0;
    const medium = stats.find(s => s.difficulty === 'Medium')?.count || 0;
    const hard = stats.find(s => s.difficulty === 'Hard')?.count || 0;
    const totalPoints = (easy * 5) + (medium * 10) + (hard * 20);
    
    console.log('===== LIVE LEETCODE DATA =====');
    console.log(`Username: ${user.username}`);
    console.log(`Easy Solved: ${easy}`);
    console.log(`Medium Solved: ${medium}`);
    console.log(`Hard Solved: ${hard}`);
    console.log(`Total Points: ${totalPoints}`);
    console.log('\nFormula: (Easy × 5) + (Medium × 10) + (Hard × 20)');
    console.log(`Calculation: (${easy} × 5) + (${medium} × 10) + (${hard} × 20) = ${totalPoints}`);
    console.log('\n✅ These are REAL points from your actual LeetCode account!');
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

verifyLeetCodeStats();
