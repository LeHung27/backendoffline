const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");
const Database = require("better-sqlite3");

const root = path.join(__dirname, "..");
const dbPath = path.join(root, "data", "lab.db");

if (!fs.existsSync(dbPath)) {
  execSync("node scripts/init-db.js", { cwd: root, stdio: "inherit" });
} else {
  const db = new Database(dbPath);
  const row = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='leads'"
    )
    .get();
  if (!row) {
    db.exec(`
      CREATE TABLE leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        raw_json TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);
  }
  db.close();
}
