const express = require('express');
const { get, all } = require('../database');

const router = express.Router();

router.get('/', async (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });

  const row = await get('SELECT * FROM current_playing WHERE user_id = ?', [userId]);

  if (!row || !row.is_playing) {
    const last = await get('SELECT * FROM plays WHERE user_id = ? ORDER BY played_at DESC LIMIT 1', [userId]);
    return res.json({ is_playing: false, last_played: last || null });
  }
  res.json({ is_playing: true, track: row });
});

module.exports = router;
