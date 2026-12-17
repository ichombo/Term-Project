const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, ".env.docker");

function readLocalAdminConfig() {
  try {
    const file = path.join(root, "config", "admins.local.json");
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw new Error("The local administrator configuration could not be read.");
  }
}

try {
  // Validate the configured identities with the same rules the app uses.
  require("../config/admins");
  const admins = process.env.ETHEREAL_ADMINS_JSON ?? JSON.stringify(readLocalAdminConfig());
  const contents = [
    `ETHEREAL_ADMINS_JSON=${JSON.stringify(JSON.parse(admins))}`,
    `SESSION_SECRET=${randomBytes(32).toString("hex")}`,
    "",
  ].join("\n");
  fs.writeFileSync(output, contents, { mode: 0o600, flag: "wx" });
  console.log("Created the private Docker environment file.");
} catch (error) {
  if (error.code === "EEXIST") {
    console.log("The private Docker environment file is already set up.");
  } else {
    console.error(error.message);
    process.exitCode = 1;
  }
}
