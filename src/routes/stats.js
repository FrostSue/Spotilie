const express = require('express');
const { all, get } = require('../database');

const router = express.Router();

function getPeriodRange(period) {
  const now = Date.now();
  const day = 86400000;
  if (period === 'daily') return now - day;
  if (period === 'weekly') return now - day * 7;
  if (period === 'monthly') return now - day * 30;
  return now - day;
}

router.get('/', async (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });

  const period = req.query.period || 'daily';
  const since = getPeriodRange(period);

  const [topTracks, topArtists, minutesRow, countRow] = await Promise.all([
    all(
      `SELECT track_id, track_name, artist_name, album_art,
              COUNT(*) as play_count, SUM(duration_ms) as total_ms
       FROM plays WHERE user_id = ? AND played_at > ?
       GROUP BY track_id ORDER BY play_count DESC LIMIT 10`,
      [userId, since]
    ),
    all(
      `SELECT artist_name, COUNT(*) as play_count, SUM(duration_ms) as total_ms
       FROM plays WHERE user_id = ? AND played_at > ?
       GROUP BY artist_name ORDER BY play_count DESC LIMIT 10`,
      [userId, since]
    ),
    get(
      `SELECT COALESCE(SUM(duration_ms), 0) / 60000 as minutes
       FROM plays WHERE user_id = ? AND played_at > ?`,
      [userId, since]
    ),
    get(
      `SELECT COUNT(*) as count FROM plays WHERE user_id = ? AND played_at > ?`,
      [userId, since]
    ),
  ]);

  res.json({
    period,
    topTracks,
    topArtists,
    totalMinutes: minutesRow?.minutes || 0,
    totalPlays: countRow?.count || 0,
  });
});

module.exports = router;
