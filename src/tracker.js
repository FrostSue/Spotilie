const { getCurrentlyPlaying } = require('./spotify');
const { getDb } = require('./database');

const POLL_INTERVAL = 30000;
let lastTrackId = null;

function loadLastTrackId() {
  try {
    const db = getDb();
    const row = db.prepare('SELECT track_id FROM plays ORDER BY played_at DESC LIMIT 1').get();
    if (row) lastTrackId = row.track_id;
  } catch (_) {}
}

async function poll() {
  try {
    const data = await getCurrentlyPlaying();
    const db = getDb();

    if (!data || !data.item) {
      db.prepare(`UPDATE current_playing SET is_playing = 0, updated_at = ? WHERE id = 1`).run(Date.now());
      return;
    }

    const track = data.item;
    const now = Date.now();

    db.prepare(`
      INSERT INTO current_playing (id, track_id, track_name, artist_name, album_name, album_art, progress_ms, duration_ms, is_playing, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        track_id=excluded.track_id, track_name=excluded.track_name,
        artist_name=excluded.artist_name, album_name=excluded.album_name,
        album_art=excluded.album_art, progress_ms=excluded.progress_ms,
        duration_ms=excluded.duration_ms, is_playing=1, updated_at=excluded.updated_at
    `).run(
      track.id, track.name,
      track.artists.map((a) => a.name).join(', '),
      track.album.name,
      track.album.images?.[0]?.url || null,
      data.progress_ms, track.duration_ms, now
    );

    if (data.is_playing && track.id !== lastTrackId) {
      db.prepare(`
        INSERT INTO plays (track_id, track_name, artist_name, album_name, album_art, played_at, duration_ms, progress_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        track.id, track.name,
        track.artists.map((a) => a.name).join(', '),
        track.album.name,
        track.album.images?.[0]?.url || null,
        now, track.duration_ms, data.progress_ms
      );
      lastTrackId = track.id;
    }
  } catch (err) {
    if (!err.message?.includes('Not authenticated')) {
      console.error('[tracker]', err.message);
    }
  }
}

function startTracker() {
  loadLastTrackId();
  poll();
  setInterval(poll, POLL_INTERVAL);
  console.log('[tracker] Started polling every 30 seconds');
}

module.exports = { startTracker };
