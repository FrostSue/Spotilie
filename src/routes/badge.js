const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

router.get('/now-playing.svg', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM current_playing WHERE id = 1').get();

  const isPlaying = row?.is_playing;
  const trackName = row?.track_name ? row.track_name.substring(0, 40) : 'Nothing playing';
  const artistName = row?.artist_name ? row.artist_name.substring(0, 30) : '';
  const label = isPlaying ? '▶ now playing' : '◼ last played';
  const displayText = artistName ? `${trackName} — ${artistName}` : trackName;

  const totalWidth = Math.min(Math.max(displayText.length * 7 + 160, 280), 500);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20">
    <linearGradient id="s" x2="0" y2="100%">
      <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
      <stop offset="1" stop-opacity=".1"/>
    </linearGradient>
    <clipPath id="r"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></clipPath>
    <g clip-path="url(#r)">
      <rect width="90" height="20" fill="#1DB954"/>
      <rect x="90" width="${totalWidth - 90}" height="20" fill="#555"/>
      <rect width="${totalWidth}" height="20" fill="url(#s)"/>
    </g>
    <g fill="#fff" text-rendering="geometricPrecision" font-size="11" font-family="DejaVu Sans,Verdana,Geneva,sans-serif">
      <text x="8" y="15" fill="#010101" fill-opacity=".3">${label}</text>
      <text x="8" y="14">${label}</text>
      <text x="98" y="15" fill="#010101" fill-opacity=".3">${displayText}</text>
      <text x="98" y="14">${displayText}</text>
    </g>
  </svg>`;

  res.set({ 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache' });
  res.send(svg);
});

module.exports = router;
