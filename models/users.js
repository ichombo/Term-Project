const bcrypt = require("bcryptjs");
const db = require("../db/database");
const { getAdminIdentity } = require("../config/admins");

function validPassword(password) {
  return password.length >= 8 && Buffer.byteLength(password, "utf8") <= 72;
}

function createUser(name, email, password) {
  if (getAdminIdentity(email)) return;
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash)
    SELECT ?, ?, ? FROM store_settings WHERE id = 1 AND registration_open = 1
  `).run(name, email, passwordHash);
  if (result.changes) return result.lastInsertRowid;
}

function applyAdminPolicy(user) {
  if (user?.role === "admin" && !getAdminIdentity(user.email)) user.role = "customer";
  return user;
}

function getUserById(userId) {
  const user = db.prepare(`
    SELECT user_id AS id, name, email, newsletter, mastery_tips AS masteryTips,
           created_at AS createdAt, role, suspended, session_version AS sessionVersion
    FROM users WHERE user_id = ?
  `).get(userId);
  return applyAdminPolicy(user);
}

function authenticate(email, password) {
  const user = db.prepare(`
    SELECT user_id AS id, role, password_hash AS passwordHash FROM users
    WHERE email = ? AND suspended = 0
  `).get(email);
  if (getAdminIdentity(email) && user?.role !== "admin") return;
  if (user && Buffer.byteLength(password, "utf8") <= 72 && bcrypt.compareSync(password, user.passwordHash)) {
    return user.id;
  }
}

function updateUser(userId, { name, email, newsletter, masteryTips }, newPassword) {
  const passwordHash = newPassword ? bcrypt.hashSync(newPassword, 10) : null;
  db.prepare(`
    UPDATE users SET name = ?, email = ?, newsletter = ?, mastery_tips = ?,
      password_hash = COALESCE(?, password_hash)
    WHERE user_id = ?
  `).run(name, email, Number(newsletter), Number(masteryTips), passwordHash, userId);
}

function listUsers(query) {
  return db.prepare(`
    SELECT user_id AS id, name, email, created_at AS createdAt, role, suspended
    FROM users
    WHERE instr(lower(name), lower(@query)) > 0 OR instr(lower(email), lower(@query)) > 0
    ORDER BY user_id DESC
  `).all({ query }).map(applyAdminPolicy);
}

function countUsers() {
  return db.prepare(`
    SELECT count(*) AS total, count(*) FILTER (WHERE suspended = 1) AS suspended
    FROM users
  `).get();
}

function updateStatus(actorId, targetId, suspended) {
  if (getUserById(actorId)?.role !== "admin") return 0;
  return db.prepare(`
    UPDATE users
    SET session_version = session_version + (suspended <> @suspended), suspended = @suspended
    WHERE user_id = @targetId AND user_id <> @actorId AND EXISTS (
      SELECT 1 FROM users WHERE user_id = @actorId AND role = 'admin' AND suspended = 0
    )
  `).run({ actorId, targetId, suspended: Number(suspended) }).changes;
}

function provisionAdmin(email, password) {
  const identity = getAdminIdentity(email);
  if (!identity || !validPassword(password)) return false;

  db.prepare(`
    INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')
    ON CONFLICT (email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash,
      role = 'admin', suspended = 0, session_version = users.session_version + 1
  `).run(identity.name, identity.email, bcrypt.hashSync(password, 10));
  return true;
}

module.exports = {
  validPassword, createUser, getUserById, authenticate, updateUser, listUsers, countUsers,
  updateStatus, provisionAdmin,
};
