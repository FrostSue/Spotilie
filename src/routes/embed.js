const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/now', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).send('Missing user_id');

  const db = getDb();
  const row = db.prepare('SELECT * FROM current_playing WHERE user_id = ?').get(userId);

  const isPlaying = row?.is_playing;
  const trackName = row?.track_name || 'Nothing playing';
  const artistName = row?.artist_name || '';
  const trackId = row?.track_id;
  const spotifyUrl = trackId ? `https://open.spotify.com/track/${trackId}` : 'https://open.spotify.com';
  const icon = isPlaying ? '▶' : '◼';
  const label = artistName ? `${icon} ${trackName} — ${artistName}` : `${icon} ${trackName}`;

  res.set('Content-Type', 'text/html');
  res.send(`<!doctype html><html><head><meta charset="utf-8">
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:transparent;display:flex;align-items:center;height:100%}
a{color:${isPlaying ? '#1DB954' : '#888'};text-decoration:none;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;max-width:100%}
a:hover{text-decoration:underline}</style>
<script>setTimeout(()=>location.reload(),30000)</script>
</head><body>
<a href="${spotifyUrl}" target="_blank" rel="noopener">${label}</a>
</body></html>`);
});

router.get('/now.json', (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: 'Missing user_id' });

  const db = getDb();
  const row = db.prepare('SELECT * FROM current_playing WHERE user_id = ?').get(userId);
  res.json({
    is_playing: !!row?.is_playing,
    track_name: row?.track_name || null,
    artist_name: row?.artist_name || null,
    spotify_url: row?.track_id ? `https://open.spotify.com/track/${row.track_id}` : null,
  });
});

module.exports = router;
