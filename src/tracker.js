const { getCurrentlyPlaying } = require('./spotify');
const { getDb } = require('./database');

const POLL_INTERVAL = 30000;
let lastTrackId = null;
let lastPlayedAt = 0;

async function poll() {
  try {
    const data = await getCurrentlyPlaying();
    const db = getDb();

    if (!data || !data.item) {
      db.prepare(`
        UPDATE current_playing SET is_playing = 0, updated_at = ? WHERE id = 1
      `).run(Date.now());
      lastTrackId = null;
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

    const isNewPlay = track.id !== lastTrackId || (now - lastPlayedAt) > 60000;
    if (data.is_playing && isNewPlay) {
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
      lastPlayedAt = now;
    }
  } catch (err) {
    if (!err.message?.includes('Not authenticated')) {
      console.error('[tracker]', err.message);
    }
  }
}

function startTracker() {
  poll();
  setInterval(poll, POLL_INTERVAL);
  console.log('[tracker] Started polling every 30 seconds');
}

module.exports = { startTracker };
