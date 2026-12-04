const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/data', (req, res) => {
  const db = getDb();
  const current = db.prepare('SELECT * FROM current_playing WHERE id = 1').get();
  const recent = db.prepare('SELECT * FROM plays ORDER BY played_at DESC LIMIT 5').all();
  res.json({ current: current || null, recent });
});

module.exports = router;
