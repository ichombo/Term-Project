const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const { getAdminIdentity } = require("../config/admins");

async function main() {
  const email = process.argv[2] || "";
  const identity = getAdminIdentity(email);
  if (!identity) throw new Error("Provide an email from the private administrator configuration.");
  if (!process.stdin.isTTY) throw new Error("Run this command in a terminal to enter the password privately.");

  const { provisionAdmin, validPassword } = require("../models/users");
  const hiddenOutput = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const terminal = createInterface({ input: process.stdin, output: hiddenOutput, terminal: true, historySize: 0 });
  const cancelled = new AbortController();
  terminal.on("SIGINT", () => cancelled.abort());
  terminal.once("close", () => cancelled.abort());

  try {
    process.stderr.write("Enter the admin password (hidden) ");
    const password = await terminal.question("", { signal: cancelled.signal });
    process.stderr.write("\nConfirm the admin password (hidden) ");
    const confirmation = await terminal.question("", { signal: cancelled.signal });
    process.stderr.write("\n");
    if (!validPassword(password)) throw new Error("Use at least 8 characters and at most 72 bytes.");
    if (password !== confirmation) throw new Error("The passwords do not match.");
    await provisionAdmin(identity.email, password);
    console.log("Admin account provisioned. Sign in to open the dashboard.");
  } finally {
    terminal.close();
  }
}

main().catch((error) => {
  console.error(error.name === "AbortError" ? "\nAdmin setup cancelled." : error.message);
  process.exitCode = 1;
});
