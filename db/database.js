const Database = require("better-sqlite3");
const fs = require("node:fs");
const path = require("node:path");

const databasePath = process.env.ETHEREAL_DB_PATH || path.join(__dirname, "app.db");
const db = new Database(databasePath);
db.pragma("foreign_keys = ON");

db.transaction(() => {
  db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  if (db.pragma("user_version", { simple: true }) === 0) {
    db.exec(fs.readFileSync(path.join(__dirname, "migrations", "001-admin.sql"), "utf8"));
    db.pragma("user_version = 1");
  }
}).immediate();

module.exports = db;
