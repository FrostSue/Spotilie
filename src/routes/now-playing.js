const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });

  const db = getDb();
  const row = db.prepare('SELECT * FROM current_playing WHERE user_id = ?').get(userId);

  if (!row || !row.is_playing) {
    const last = db.prepare('SELECT * FROM plays WHERE user_id = ? ORDER BY played_at DESC LIMIT 1').get(userId);
    return res.json({ is_playing: false, last_played: last || null });
  }
  res.json({ is_playing: true, track: row });
});

module.exports = router;
