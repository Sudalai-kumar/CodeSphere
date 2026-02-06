const axios = require('axios');

const LEETCODE_API_URL = 'https://leetcode.com/graphql';
const USERNAME = 'sudalaikumar995';

async function checkSubmissionLimit() {
  const query = `
    query getRecentSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        id
        title
        timestamp
      }
    }
  `;

  try {
    console.log(`Requesting 50 submissions for ${USERNAME}...`);
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { username: USERNAME, limit: 50 },
    });

    const submissions = response.data.data.recentAcSubmissionList;
    console.log(`Received ${submissions.length} submissions.`);
    
    if (submissions.length === 20) {
        console.log("⚠️ CONFIRMED: API returned exactly 20. Likely a hard cap.");
    } else {
        console.log("✅ API returned more than 20!");
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkSubmissionLimit();
