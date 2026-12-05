const axios = require('axios');
const { getDb } = require('./database');

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI;

const SCOPES = [
  'user-read-currently-playing',
  'user-read-recently-played',
  'user-read-playback-state',
].join(' ');

function getAuthUrl(userId) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    state: String(userId),
  });
  return `https://accounts.spotify.com/authorize?${params}`;
}

async function exchangeCode(code, userId) {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
  });
  const auth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const { data } = await axios.post('https://accounts.spotify.com/api/token', params, {
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  saveTokens(userId, data.access_token, data.refresh_token, data.expires_in);
  return data;
}

async function refreshAccessToken(userId) {
  const db = getDb();
  const row = db.prepare('SELECT refresh_token FROM tokens WHERE user_id = ?').get(userId);
  if (!row?.refresh_token) throw new Error('Not authenticated');

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: row.refresh_token,
  });
  const auth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const { data } = await axios.post('https://accounts.spotify.com/api/token', params, {
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  saveTokens(userId, data.access_token, data.refresh_token || row.refresh_token, data.expires_in);
  return data.access_token;
}

function saveTokens(userId, accessToken, refreshToken, expiresIn) {
  const db = getDb();
  const expiresAt = Date.now() + (expiresIn - 60) * 1000;
  db.prepare(`
    INSERT INTO tokens (user_id, access_token, refresh_token, expires_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      access_token=excluded.access_token,
      refresh_token=COALESCE(excluded.refresh_token, refresh_token),
      expires_at=excluded.expires_at
  `).run(String(userId), accessToken, refreshToken, expiresAt);
}

async function getValidToken(userId) {
  const db = getDb();
  const row = db.prepare('SELECT access_token, expires_at FROM tokens WHERE user_id = ?').get(String(userId));
  if (!row) throw new Error('Not authenticated');
  if (Date.now() >= row.expires_at) return refreshAccessToken(userId);
  return row.access_token;
}

function isAuthenticated(userId) {
  const db = getDb();
  const row = db.prepare('SELECT user_id FROM tokens WHERE user_id = ?').get(String(userId));
  return !!row;
}

function getAllUserIds() {
  const db = getDb();
  return db.prepare('SELECT user_id FROM tokens').all().map((r) => r.user_id);
}

async function getCurrentlyPlaying(userId) {
  const token = await getValidToken(userId);
  const { data, status } = await axios.get('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: (s) => s < 500,
  });
  if (status === 204 || !data?.item) return null;
  return data;
}

module.exports = {
  getAuthUrl, exchangeCode, getValidToken, isAuthenticated,
  getAllUserIds, getCurrentlyPlaying, saveTokens,
};
