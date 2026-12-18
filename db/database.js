const path = require("node:path");

const hostedUrl = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const isVercel = process.env.VERCEL === "1";
if (isVercel && (!hostedUrl || hostedUrl.startsWith("file:") || !authToken || !process.env.SESSION_SECRET)) {
  throw new Error("Configure Turso and SESSION_SECRET before deploying ETHEREAL to Vercel.");
}

const { schema, migrations } = isVercel
  ? require("../build/vercel-assets.cjs").database
  : require("./schema-files").readSchema();

const remote = hostedUrl ? require("@libsql/client").createClient({ url: hostedUrl, authToken }) : null;
const local = remote ? null : openLocalDatabase();

function openLocalDatabase() {
  const Database = require("better-sqlite3");
  const instance = new Database(process.env.ETHEREAL_DB_PATH || path.join(__dirname, "app.db"));
  instance.pragma("foreign_keys = ON");
  instance.transaction(() => {
    instance.exec(schema);
    const version = instance.pragma("user_version", { simple: true });
    for (let index = version; index < migrations.length; index += 1) {
      instance.exec(migrations[index]);
      instance.pragma(`user_version = ${index + 1}`);
    }
  }).immediate();
  return instance;
}

async function migrateRemote() {
  const ledger = await remote.execute("SELECT 1 FROM sqlite_schema WHERE name = 'schema_migrations' AND type = 'table'");
  if (ledger.rows.length) {
    const { rows } = await remote.execute("SELECT coalesce(max(version), 0) AS version FROM schema_migrations");
    if (rows[0].version >= migrations.length) return;
  }

  const transaction = await remote.transaction("write");
  try {
    await transaction.execute("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY)");
    const { rows } = await transaction.execute("SELECT coalesce(max(version), 0) AS version FROM schema_migrations");
    const version = rows[0].version;
    if (version === 0) await transaction.executeMultiple(schema);
    for (let index = version; index < migrations.length; index += 1) {
      await transaction.executeMultiple(migrations[index]);
      await transaction.execute({ sql: "INSERT INTO schema_migrations (version) VALUES (?)", args: [index + 1] });
    }
    await transaction.commit();
  } finally {
    transaction.close();
  }
}

let migration;
function ensureRemoteSchema() {
  migration ||= migrateRemote().catch((error) => {
    migration = undefined;
    throw error;
  });
  return migration;
}

function executeLocal({ sql, args = [] }) {
  const statement = local.prepare(sql);
  if (statement.reader) return { rows: statement.all(args) };
  const { changes, lastInsertRowid } = statement.run(args);
  return { rowsAffected: changes, lastInsertRowid };
}

async function run(sql, args) {
  if (!remote) return executeLocal({ sql, args });
  await ensureRemoteSchema();
  return remote.execute({ sql, args });
}

async function all(sql, args) {
  return (await run(sql, args)).rows;
}

async function get(sql, args) {
  return (await all(sql, args))[0];
}

async function batch(statements) {
  if (!remote) {
    return local.transaction(() => statements.map(executeLocal)).immediate();
  }
  await ensureRemoteSchema();
  return remote.batch(statements, "write");
}

module.exports = { run, get, all, batch, hosted: Boolean(remote), isVercel };
