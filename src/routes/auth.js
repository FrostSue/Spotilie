const express = require('express');
const { getAuthUrl, exchangeCode } = require('../spotify');

const router = express.Router();

router.get('/login', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).send('Missing user_id. Use the link from the Telegram bot.');
  res.redirect(getAuthUrl(userId));
});

router.get('/callback', async (req, res) => {
  const { code, state: userId, error } = req.query;
  if (error) return res.status(400).send(`Auth error: ${error}`);
  if (!code || !userId) return res.status(400).send('Invalid callback — missing code or state.');
  try {
    await exchangeCode(code, userId);
    res.send(`
      <!doctype html><html><head><meta charset="utf-8">
      <style>body{font-family:-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#121212;color:#fff}
      .box{text-align:center}.icon{font-size:48px;margin-bottom:16px}.title{font-size:22px;font-weight:700;color:#1DB954}.sub{color:#b3b3b3;margin-top:8px}</style>
      </head><body><div class="box">
        <div class="icon">✅</div>
        <div class="title">Spotify connected!</div>
        <div class="sub">You can close this tab and go back to Telegram.</div>
      </div></body></html>
    `);
  } catch (err) {
    res.status(500).send(`Token exchange failed: ${err.message}`);
  }
});

router.get('/status', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });
  try {
    const { getDb } = require('../database');
    const db = getDb();
    const row = db.prepare('SELECT user_id FROM tokens WHERE user_id = ?').get(String(userId));
    res.json({ connected: !!row });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/token', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });
  try {
    const { getDb } = require('../database');
    const db = getDb();
    db.prepare('DELETE FROM tokens WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM current_playing WHERE user_id = ?').run(userId);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
