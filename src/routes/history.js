const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 50);
  const db = getDb();
  const rows = db.prepare(`
    SELECT track_id, track_name, artist_name, album_name, album_art, played_at, duration_ms
    FROM plays ORDER BY played_at DESC LIMIT ?
  `).all(limit);
  res.json(rows);
});

module.exports = router;
