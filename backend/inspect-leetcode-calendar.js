const axios = require('axios');

const LEETCODE_API_URL = 'https://leetcode.com/graphql';
const USERNAME = 'sudalaikumar995'; // Correct username from DB

const query = `
  query getUserCalendar($username: String!) {
    matchedUser(username: $username) {
      username
      submissionCalendar
      submitStats: submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
  }
`;

async function checkCalendar() {
  try {
    console.log(`Fetching calendar for ${USERNAME}...`);
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { username: USERNAME },
    }, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (response.data.errors) {
      console.error('Errors:', JSON.stringify(response.data.errors, null, 2));
      return;
    }

    const data = response.data.data.matchedUser;
    
    if (!data) {
      console.log('User not found or no data returned.');
      return;
    }

    console.log('Calendar Data (First 100 chars):', data.submissionCalendar.substring(0, 100) + '...');
    
    // Parse the JSON string
    const calendar = JSON.parse(data.submissionCalendar);
    
    // Convert a few timestamps to dates to verify
    console.log('\nSample Calendar Entries:');
    const entries = Object.entries(calendar);
    const lastEntries = entries.slice(-5); // Show last 5 days
    
    lastEntries.forEach(([timestamp, count]) => {
      const date = new Date(parseInt(timestamp) * 1000);
      console.log(`${date.toISOString()} : ${count} submissions`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkCalendar();
