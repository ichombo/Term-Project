const { Store } = require("express-session");
const db = require("../db/database");

const sessionLifetime = 24 * 60 * 60 * 1000;

class SessionStore extends Store {
  get(id, callback) {
    db.get("SELECT data FROM sessions WHERE session_id = ? AND expires_at > ?", [id, Date.now()])
      .then((row) => row?.data ? JSON.parse(row.data) : null)
      .then((data) => callback(null, data), callback);
  }

  set(id, data, callback) {
    const now = Date.now();
    const expiresAt = new Date(data.cookie.expires).getTime() || now + sessionLifetime;
    db.batch([
      { sql: "DELETE FROM sessions WHERE expires_at <= ?", args: [now] },
      {
        sql: `INSERT INTO sessions (session_id, data, expires_at) VALUES (?, ?, ?)
              ON CONFLICT (session_id) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at
              WHERE sessions.data IS NOT NULL`,
        args: [id, JSON.stringify(data), expiresAt],
      },
    ]).then(() => callback(null), callback);
  }

  destroy(id, callback) {
    // Keep an expiry marker so an in-flight request cannot recreate a logged-out session.
    db.run(`INSERT INTO sessions (session_id, data, expires_at) VALUES (?, NULL, ?)
            ON CONFLICT (session_id) DO UPDATE SET data = NULL, expires_at = excluded.expires_at`,
    [id, Date.now() + sessionLifetime]).then(() => callback(null), callback);
  }
}

module.exports = { SessionStore, sessionLifetime };
