const express = require('express');
const router = express.Router();
const axios = require('axios');
const { protect } = require('../middleware/auth');
const User = require('../models/User');

const parseCodeChefProfile = (html, username) => {
  const normalized = (html || '').replace(/\s+/g, ' ');

  const ratingMatch = normalized.match(/class="rating-number"[^>]*>(\d+)</i);
  const starsMatch = normalized.match(/class="rating"[^>]*>([^<]*\*)/i);
  const globalRankMatch = normalized.match(/Global\s*Rank[^\d]*(\d+)/i);

  if (!ratingMatch) {
    return null;
  }

  const starsFromRating = starsMatch?.[1]?.replace(/\s/g, '').length || 0;

  return {
    username,
    rating: Number(ratingMatch[1]) || 0,
    stars: starsFromRating,
    globalRank: Number(globalRankMatch?.[1]) || 0
  };
};

// @route   POST /api/coding-profiles/fetch
// @desc    Fetch coding profiles from external platforms
// @access  Private
router.post('/fetch', protect, async (req, res) => {
  try {
    const leetcode = req.body.leetcode?.trim();
    const codechef = req.body.codechef?.trim();
    const codeforces = req.body.codeforces?.trim();
    const profiles = {};

    if (!leetcode && !codechef && !codeforces) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one handle'
      });
    }

    // Fetch LeetCode profile
    if (leetcode) {
      try {
        const lcResponse = await axios.post('https://leetcode.com/graphql', {
          query: `
            query getUserProfile($username: String!) {
              matchedUser(username: $username) {
                username
                submitStats {
                  acSubmissionNum {
                    difficulty
                    count
                  }
                }
                profile {
                  ranking
                }
              }
              userContestRanking(username: $username) {
                rating
                globalRanking
              }
            }
          `,
          variables: { username: leetcode }
        }, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000
        });

        if (lcResponse.data?.data?.matchedUser) {
          const lcUser = lcResponse.data.data.matchedUser;
          const submissions = lcUser.submitStats?.acSubmissionNum || [];
          const allEntry = submissions.find((item) => item.difficulty === 'All');
          const easyEntry = submissions.find((item) => item.difficulty === 'Easy');
          const mediumEntry = submissions.find((item) => item.difficulty === 'Medium');
          const hardEntry = submissions.find((item) => item.difficulty === 'Hard');
          const contest = lcResponse.data.data.userContestRanking;
          
          profiles.leetcode = {
            username: leetcode,
            problemsSolved: allEntry?.count ?? 0,
            easy: easyEntry?.count ?? 0,
            medium: mediumEntry?.count ?? 0,
            hard: hardEntry?.count ?? 0,
            rating: typeof contest?.rating === 'number' ? Math.round(contest.rating) : null,
            ranking: typeof lcUser.profile?.ranking === 'number' && lcUser.profile.ranking > 0 ? lcUser.profile.ranking : null,
            contestGlobalRank: typeof contest?.globalRanking === 'number' ? contest.globalRanking : null
          };
        } else {
          profiles.leetcode = { error: 'LeetCode user not found' };
        }
      } catch (error) {
        profiles.leetcode = { error: 'Failed to fetch LeetCode profile' };
      }
    }

    // Fetch CodeChef profile
    if (codechef) {
      try {
        const ccResponse = await axios.get(`https://codechef-api.vercel.app/handle/${codechef}`, {
          timeout: 10000
        });

        if (ccResponse.data?.success) {
          profiles.codechef = {
            username: codechef,
            rating: ccResponse.data.rating || 0,
            stars: ccResponse.data.stars || 0,
            globalRank: ccResponse.data.globalRank || 0
          };
        } else {
          const fallbackResponse = await axios.get(`https://www.codechef.com/users/${codechef}`, {
            timeout: 10000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const parsedProfile = parseCodeChefProfile(fallbackResponse.data, codechef);
          profiles.codechef = parsedProfile || { error: 'CodeChef user not found' };
        }
      } catch (error) {
        try {
          const fallbackResponse = await axios.get(`https://www.codechef.com/users/${codechef}`, {
            timeout: 10000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const parsedProfile = parseCodeChefProfile(fallbackResponse.data, codechef);
          profiles.codechef = parsedProfile || { error: 'CodeChef user not found' };
        } catch (fallbackError) {
          profiles.codechef = { error: 'Failed to fetch CodeChef profile' };
        }
      }
    }

    // Fetch Codeforces profile
    if (codeforces) {
      try {
        const cfResponse = await axios.get(`https://codeforces.com/api/user.info?handles=${codeforces}`, {
          timeout: 10000
        });

        if (cfResponse.data?.status === 'OK' && cfResponse.data.result?.length > 0) {
          const cfUser = cfResponse.data.result[0];
          profiles.codeforces = {
            username: codeforces,
            rating: cfUser.rating || 0,
            rank: cfUser.rank || 'unrated'
          };
        } else {
          profiles.codeforces = { error: 'Codeforces user not found' };
        }
      } catch (error) {
        profiles.codeforces = { error: 'Failed to fetch Codeforces profile' };
      }
    }

    // Update user's coding profiles
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.codingProfiles || typeof user.codingProfiles !== 'object') {
      user.codingProfiles = {};
    }

    if (profiles.leetcode && !profiles.leetcode.error) {
      user.codingProfiles.leetcode = profiles.leetcode;
    }
    if (profiles.codechef && !profiles.codechef.error) {
      user.codingProfiles.codechef = profiles.codechef;
    }
    if (profiles.codeforces && !profiles.codeforces.error) {
      user.codingProfiles.codeforces = profiles.codeforces;
    }
    await user.save();

    const hasErrors = Object.values(profiles).some((profile) => profile?.error);

    res.json({
      success: true,
      message: hasErrors ? 'Profiles fetched with some issues' : 'Coding profiles fetched successfully',
      profiles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
