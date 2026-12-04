const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM current_playing WHERE id = 1').get();
  if (!row || !row.is_playing) {
    const last = db.prepare('SELECT * FROM plays ORDER BY played_at DESC LIMIT 1').get();
    return res.json({ is_playing: false, last_played: last || null });
  }
  res.json({ is_playing: true, track: row });
});

module.exports = router;
