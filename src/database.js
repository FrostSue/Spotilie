const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/spotilie.db');

let db;

function needsMigration(database) {
  try {
    const cols = database.prepare("PRAGMA table_info(tokens)").all();
    return !cols.some((c) => c.name === 'user_id');
  } catch {
    return false;
  }
}

function initDatabase() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  if (needsMigration(db)) {
    console.log('[db] Migrating schema to multi-user...');
    db.exec('DROP TABLE IF EXISTS tokens; DROP TABLE IF EXISTS plays; DROP TABLE IF EXISTS current_playing;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS tokens (
      user_id TEXT PRIMARY KEY,
      access_token TEXT,
      refresh_token TEXT,
      expires_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS plays (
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
    );
    CREATE INDEX IF NOT EXISTS idx_plays_user_played ON plays(user_id, played_at DESC);
    CREATE INDEX IF NOT EXISTS idx_plays_user_track ON plays(user_id, track_id);

    CREATE TABLE IF NOT EXISTS current_playing (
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
    );
  `);

  return db;
}

function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

module.exports = { initDatabase, getDb };
