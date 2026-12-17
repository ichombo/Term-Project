CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  newsletter INTEGER NOT NULL DEFAULT 1 CHECK (newsletter IN (0, 1)),
  mastery_tips INTEGER NOT NULL DEFAULT 0 CHECK (mastery_tips IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS wishlist_items (
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  product_slug TEXT NOT NULL,
  PRIMARY KEY (user_id, product_slug)
);
