const users = require("../models/users");

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run admin:grant -- your-email@example.com");
  process.exitCode = 1;
} else if (!users.grantAdmin(email)) {
  console.error("No active account has that email. Create the account first or ask an admin to reactivate it.");
  process.exitCode = 1;
} else {
  console.log(`Admin access granted to ${email}. Sign in again and open /admin.`);
}
