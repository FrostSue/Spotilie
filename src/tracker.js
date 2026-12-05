const { getAllUserIds, getCurrentlyPlaying } = require('./spotify');
const { getDb } = require('./database');

const POLL_INTERVAL = 30000;
const lastTrackId = {};

async function pollUser(userId) {
  try {
    const data = await getCurrentlyPlaying(userId);
    const db = getDb();

    if (!data || !data.item) {
      db.prepare(`UPDATE current_playing SET is_playing = 0, updated_at = ? WHERE user_id = ?`).run(Date.now(), userId);
      return;
    }

    const track = data.item;
    const now = Date.now();
    const artistName = track.artists.map((a) => a.name).join(', ');
    const albumArt = track.album.images?.[0]?.url || null;

    db.prepare(`
      INSERT INTO current_playing (user_id, track_id, track_name, artist_name, album_name, album_art, progress_ms, duration_ms, is_playing, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        track_id=excluded.track_id, track_name=excluded.track_name,
        artist_name=excluded.artist_name, album_name=excluded.album_name,
        album_art=excluded.album_art, progress_ms=excluded.progress_ms,
        duration_ms=excluded.duration_ms, is_playing=1, updated_at=excluded.updated_at
    `).run(userId, track.id, track.name, artistName, track.album.name, albumArt, data.progress_ms, track.duration_ms, now);

    if (data.is_playing && track.id !== lastTrackId[userId]) {
      db.prepare(`
        INSERT INTO plays (user_id, track_id, track_name, artist_name, album_name, album_art, played_at, duration_ms, progress_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, track.id, track.name, artistName, track.album.name, albumArt, now, track.duration_ms, data.progress_ms);
      lastTrackId[userId] = track.id;
    }
  } catch (err) {
    if (!err.message?.includes('Not authenticated')) {
      console.error(`[tracker:${userId}]`, err.message);
    }
  }
}

async function pollAll() {
  const userIds = getAllUserIds();
  await Promise.all(userIds.map(pollUser));
}

function initLastTrackIds() {
  try {
    const db = getDb();
    const rows = db.prepare(`
      SELECT user_id, track_id FROM plays
      WHERE (user_id, played_at) IN (
        SELECT user_id, MAX(played_at) FROM plays GROUP BY user_id
      )
    `).all();
    rows.forEach((r) => { lastTrackId[r.user_id] = r.track_id; });
  } catch (_) {}
}

function startTracker() {
  initLastTrackIds();
  pollAll();
  setInterval(pollAll, POLL_INTERVAL);
  console.log('[tracker] Started polling every 30 seconds');
}

module.exports = { startTracker, pollUser };
