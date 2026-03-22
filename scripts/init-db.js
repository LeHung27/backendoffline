const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dbPath = path.join(__dirname, "..", "data", "lab.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.exec(`
  DROP TABLE IF EXISTS users;
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user'
  );
`);

const insert = db.prepare(
  "INSERT INTO users (username, password, role) VALUES (@username, @password, @role)"
);

insert.run({ username: "admin", password: "123456", role: "admin" });
insert.run({ username: "demo", password: "demo123", role: "user" });

db.exec(`
  DROP TABLE IF EXISTS leads;
  CREATE TABLE leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_json TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

db.close();
console.log("Đã khởi tạo CSDL:", dbPath);
