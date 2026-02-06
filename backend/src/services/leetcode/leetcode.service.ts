
import axios from 'axios';

const LEETCODE_API_URL = 'https://leetcode.com/graphql';

export const getLeetCodeProfile = async (username: string) => {
  const query = `
    query getUserProfile($username: String!) {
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

  try {
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { username },
    });

    if (response.data.errors) {
      return null;
    }

    return response.data.data.matchedUser;
  } catch (error) {
    console.error('LeetCode API Error:', error);
    return null;
  }
};

/**
 * Fetch detailed submission history for a user
 * Returns list of accepted submissions with problem details
 */
export const getLeetCodeSubmissions = async (username: string, limit = 100) => {
  const query = `
    query getRecentSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        id
        title
        titleSlug
        timestamp
      }
    }
  `;

  try {
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { username, limit },
    });

    if (response.data.errors) {
      console.error('LeetCode submissions API error:', response.data.errors);
      return [];
    }

    return response.data.data.recentAcSubmissionList || [];
  } catch (error) {
    console.error('LeetCode submissions API Error:', error);
    return [];
  }
};

/**
 * Fetch problem difficulty for a specific problem
 */
export const getLeetCodeProblemDetails = async (titleSlug: string) => {
  const query = `
    query getProblemDetails($titleSlug: String!) {
      question(titleSlug: $titleSlug) {
        questionId
        title
        difficulty
        isPaidOnly
      }
    }
  `;

  try {
    const response = await axios.post(LEETCODE_API_URL, {
      query,
      variables: { titleSlug },
    });

    if (response.data.errors) {
      return null;
    }

    return response.data.data.question;
  } catch (error) {
    console.error('LeetCode problem details API Error:', error);
    return null;
  }
};
