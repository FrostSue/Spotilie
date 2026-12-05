const { createClient } = require('@libsql/client');
const path = require('path');
const fs = require('fs');

let db;

function initDatabase() {
  const url = process.env.TURSO_DATABASE_URL || `file:${process.env.DB_PATH || path.join(__dirname, '../data/spotilie.db')}`;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url.startsWith('file:')) {
    const dir = path.dirname(url.replace('file:', ''));
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  db = createClient({ url, authToken });
  return initSchema();
}

async function initSchema() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS tokens (
      user_id TEXT PRIMARY KEY,
      access_token TEXT,
      refresh_token TEXT,
      expires_at INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS plays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      track_id TEXT NOT NULL,
      track_name TEXT NOT NULL,
      artist_name TEXT NOT NULL,
      album_name TEXT NOT NULL,
      album_art TEXT,
      played_at INTEGER NOT NULL,
      duration_ms INTEGER,
      progress_ms INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS current_playing (
      user_id TEXT PRIMARY KEY,
      track_id TEXT,
      track_name TEXT,
      artist_name TEXT,
      album_name TEXT,
      album_art TEXT,
      progress_ms INTEGER,
      duration_ms INTEGER,
      is_playing INTEGER DEFAULT 0,
      updated_at INTEGER
    )`,
    `CREATE INDEX IF NOT EXISTS idx_plays_user_played ON plays(user_id, played_at)`,
    `CREATE INDEX IF NOT EXISTS idx_plays_user_track ON plays(user_id, track_id)`,
  ], 'deferred');
  console.log('[db] Schema ready');
}

function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

// Helper: execute and return all rows
async function all(sql, args = []) {
  const r = await db.execute({ sql, args });
  return r.rows;
}

// Helper: execute and return first row or null
async function get(sql, args = []) {
  const r = await db.execute({ sql, args });
  return r.rows[0] || null;
}

// Helper: execute insert/update/delete
async function run(sql, args = []) {
  return db.execute({ sql, args });
}

module.exports = { initDatabase, getDb, all, get, run };
