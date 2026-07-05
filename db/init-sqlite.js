const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, 'click_fit.sqlite');

function initDb() {
  const db = new Database(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      userId   INTEGER PRIMARY KEY AUTOINCREMENT,
      email    TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      type     TEXT NOT NULL DEFAULT 'member',
      active   INTEGER NOT NULL DEFAULT 1
    );
  `);

  // SQLite has no stored procedures, so addUser lives here as the app-level equivalent
  function addUser(email, password, type, active) {
    return db.prepare(
      'INSERT OR IGNORE INTO users (email, password, type, active) VALUES (?, ?, ?, ?)'
    ).run(email, password, type, active);
  }

  // Seed one user the first time the app runs
  addUser('john@clickfit.io', 'ChangeMe123!', 'admin', 1);

  return db;
}

module.exports = { initDb };
