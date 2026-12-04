const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/spotilie.db');

let db;

function initDatabase() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS plays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      track_id TEXT NOT NULL,
      track_name TEXT NOT NULL,
      artist_name TEXT NOT NULL,
      album_name TEXT NOT NULL,
      album_art TEXT,
      played_at INTEGER NOT NULL,
      duration_ms INTEGER,
      progress_ms INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_plays_played_at ON plays(played_at);
    CREATE INDEX IF NOT EXISTS idx_plays_track_id ON plays(track_id);

    CREATE TABLE IF NOT EXISTS tokens (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      access_token TEXT,
      refresh_token TEXT,
      expires_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS current_playing (
      id INTEGER PRIMARY KEY CHECK (id = 1),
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
