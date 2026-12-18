CREATE TABLE sessions (
  session_id TEXT PRIMARY KEY,
  data TEXT,
  expires_at INTEGER NOT NULL
);

CREATE INDEX sessions_expiry ON sessions(expires_at);
