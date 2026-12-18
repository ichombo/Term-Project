const fs = require("node:fs");
const path = require("node:path");

function readSchema() {
  return {
    schema: fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"),
    migrations: [
      "001-admin.sql",
      "002-admin-provisioning.sql",
      "003-cart-orders.sql",
      "004-sessions.sql",
    ].map((name) => fs.readFileSync(path.join(__dirname, "migrations", name), "utf8")),
  };
}

module.exports = { readSchema };
