const Database = require("better-sqlite3");
const fs = require("node:fs");
const path = require("node:path");

const databasePath = process.env.ETHEREAL_DB_PATH || path.join(__dirname, "app.db");
const db = new Database(databasePath);
db.pragma("foreign_keys = ON");

const migrations = [
  "001-admin.sql",
  "002-admin-provisioning.sql",
  "003-cart-orders.sql",
];

db.transaction(() => {
  db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  const version = db.pragma("user_version", { simple: true });
  for (let index = version; index < migrations.length; index += 1) {
    db.exec(fs.readFileSync(path.join(__dirname, "migrations", migrations[index]), "utf8"));
    db.pragma(`user_version = ${index + 1}`);
  }
}).immediate();

module.exports = db;
