const fs = require("node:fs");
const path = require("node:path");

function readAdminConfig() {
  if (process.env.ETHEREAL_ADMINS_JSON !== undefined) return process.env.ETHEREAL_ADMINS_JSON;
  try {
    return fs.readFileSync(path.join(__dirname, "admins.local.json"), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return "[]";
  }
}

function loadAdminIdentities() {
  const source = readAdminConfig();
  let entries;
  try {
    entries = JSON.parse(source);
  } catch {
    throw new Error("Invalid private administrator configuration.");
  }
  if (!Array.isArray(entries) || entries.length > 2) {
    throw new Error("Configure up to two administrator accounts.");
  }

  const identities = new Map();
  for (const entry of entries) {
    const name = typeof entry?.name === "string" ? entry.name.trim() : "";
    const email = typeof entry?.email === "string" ? entry.email.trim().toLowerCase() : "";
    if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || identities.has(email)) {
      throw new Error("Each configured administrator needs a name and a unique valid email address.");
    }
    identities.set(email, { name, email });
  }
  return identities;
}

const identities = loadAdminIdentities();

function getAdminIdentity(email) {
  return identities.get(email.trim().toLowerCase());
}

module.exports = { getAdminIdentity };
