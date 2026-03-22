const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "data", "lab.db");

function getDb() {
  return new Database(dbPath);
}

/**
 * Cố tình ghép chuỗi trực tiếp — mô phỏng SQL Injection (theo báo cáo tuần 4).
 */
function loginVulnerable(username, password) {
  const db = getDb();
  const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
  try {
    return db.prepare(query).all();
  } finally {
    db.close();
  }
}

/** Ghép chuỗi SQL — mô phỏng lưu form (SQLi nếu payload có dấu ') */
function saveLeadVulnerable(jsonString) {
  const db = getDb();
  const query = `INSERT INTO leads (raw_json) VALUES ('${jsonString}')`;
  try {
    const info = db.prepare(query).run();
    return { ok: true, id: info.lastInsertRowid };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    db.close();
  }
}

module.exports = { getDb, loginVulnerable, saveLeadVulnerable };
