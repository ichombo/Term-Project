const bcrypt = require("bcryptjs");
const db = require("../db/database");
const { getAdminIdentity } = require("../config/admins");

function validPassword(password) {
  return password.length >= 8 && Buffer.byteLength(password, "utf8") <= 72;
}

async function createUser(name, email, password) {
  if (getAdminIdentity(email)) return;
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = await db.run(`
    INSERT INTO users (name, email, password_hash)
    SELECT ?, ?, ? FROM store_settings WHERE id = 1 AND registration_open = 1
  `, [name, email, passwordHash]);
  if (result.rowsAffected) return Number(result.lastInsertRowid);
}

function applyAdminPolicy(user) {
  if (user?.role === "admin" && !getAdminIdentity(user.email)) return { ...user, role: "customer" };
  return user;
}

async function getUserById(userId) {
  const user = await db.get(`
    SELECT user_id AS id, name, email, newsletter, mastery_tips AS masteryTips,
           created_at AS createdAt, role, suspended, session_version AS sessionVersion
    FROM users WHERE user_id = ?
  `, [userId]);
  return applyAdminPolicy(user);
}

async function authenticate(email, password) {
  const user = await db.get(`
    SELECT user_id AS id, role, password_hash AS passwordHash FROM users
    WHERE email = ? AND suspended = 0
  `, [email]);
  if (getAdminIdentity(email) && user?.role !== "admin") return;
  if (user && Buffer.byteLength(password, "utf8") <= 72 && bcrypt.compareSync(password, user.passwordHash)) {
    return user.id;
  }
}

function updateUser(userId, { name, email, newsletter, masteryTips }, newPassword) {
  const passwordHash = newPassword ? bcrypt.hashSync(newPassword, 10) : null;
  return db.run(`
    UPDATE users SET name = ?, email = ?, newsletter = ?, mastery_tips = ?,
      password_hash = COALESCE(?, password_hash)
    WHERE user_id = ?
  `, [name, email, Number(newsletter), Number(masteryTips), passwordHash, userId]);
}

async function listUsers(query) {
  const users = await db.all(`
    SELECT user_id AS id, name, email, created_at AS createdAt, role, suspended
    FROM users
    WHERE instr(lower(name), lower(@query)) > 0 OR instr(lower(email), lower(@query)) > 0
    ORDER BY user_id DESC
  `, { query });
  return users.map(applyAdminPolicy);
}

function countUsers() {
  return db.get(`
    SELECT count(*) AS total, count(*) FILTER (WHERE suspended = 1) AS suspended
    FROM users
  `);
}

async function updateStatus(actorId, targetId, suspended) {
  if ((await getUserById(actorId))?.role !== "admin") return 0;
  const result = await db.run(`
    UPDATE users
    SET session_version = session_version + (suspended <> @suspended), suspended = @suspended
    WHERE user_id = @targetId AND user_id <> @actorId AND EXISTS (
      SELECT 1 FROM users WHERE user_id = @actorId AND role = 'admin' AND suspended = 0
    )
  `, { actorId, targetId, suspended: Number(suspended) });
  return result.rowsAffected;
}

async function provisionAdmin(email, password) {
  const identity = getAdminIdentity(email);
  if (!identity || !validPassword(password)) return false;

  await db.run(`
    INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')
    ON CONFLICT (email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash,
      role = 'admin', suspended = 0, session_version = users.session_version + 1
  `, [identity.name, identity.email, bcrypt.hashSync(password, 10)]);
  return true;
}

module.exports = {
  validPassword, createUser, getUserById, authenticate, updateUser, listUsers, countUsers,
  updateStatus, provisionAdmin,
};
