ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'customer'
  CHECK (role IN ('customer', 'admin'));
ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0
  CHECK (suspended IN (0, 1));
ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE store_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  registration_open INTEGER NOT NULL DEFAULT 1 CHECK (registration_open IN (0, 1)),
  announcement TEXT NOT NULL DEFAULT '',
  support_email TEXT NOT NULL DEFAULT ''
);

INSERT INTO store_settings (id) VALUES (1);

CREATE TABLE featured_products (
  product_slug TEXT PRIMARY KEY NOT NULL,
  featured INTEGER NOT NULL CHECK (featured IN (0, 1))
);
