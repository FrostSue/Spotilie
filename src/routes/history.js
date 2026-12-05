const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });

  const limit = Math.min(parseInt(req.query.limit) || 20, 50);
  const db = getDb();
  const rows = db.prepare(`
    SELECT track_id, track_name, artist_name, album_name, album_art, played_at, duration_ms
    FROM plays WHERE user_id = ? ORDER BY played_at DESC LIMIT ?
  `).all(userId, limit);
  res.json(rows);
});

module.exports = router;
