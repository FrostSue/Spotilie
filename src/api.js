const axios = require('axios');

const BASE = process.env.SPOTILIE_API_URL || `http://localhost:${process.env.PORT || 3000}`;

async function getNowPlaying(userId) {
  const { data } = await axios.get(`${BASE}/api/now-playing`, { params: { user_id: userId } });
  return data;
}

async function getRecentlyPlayed(userId, limit = 5) {
  const { data } = await axios.get(`${BASE}/api/recently-played`, { params: { user_id: userId, limit } });
  return data;
}

async function getStats(userId, period = 'weekly') {
  const { data } = await axios.get(`${BASE}/api/stats`, { params: { user_id: userId, period } });
  return data;
}

module.exports = { getNowPlaying, getRecentlyPlayed, getStats };
