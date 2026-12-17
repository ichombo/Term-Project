const bcrypt = require("bcryptjs");
const db = require("../db/database");

function createUser(name, email, password) {
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash)
    SELECT ?, ?, ? FROM store_settings WHERE id = 1 AND registration_open = 1
  `).run(name, email, passwordHash);
  if (result.changes) return result.lastInsertRowid;
}

function getUserById(userId) {
  return db.prepare(`
    SELECT user_id AS id, name, email, newsletter, mastery_tips AS masteryTips,
           created_at AS createdAt, role, suspended, session_version AS sessionVersion
    FROM users WHERE user_id = ?
  `).get(userId);
}

function authenticate(email, password) {
  const user = db.prepare(`
    SELECT user_id AS id, password_hash AS passwordHash FROM users
    WHERE email = ? AND suspended = 0
  `).get(email);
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
  `).all({ query });
}

function countUsers() {
  return db.prepare(`
    SELECT count(*) AS total, count(*) FILTER (WHERE suspended = 1) AS suspended
    FROM users
  `).get();
}

function updateAccess(actorId, targetId, role, suspended) {
  // The actor must still be an active admin and cannot change their own access.
  return db.prepare(`
    UPDATE users
    SET session_version = session_version + (role <> @role OR suspended <> @suspended),
        role = @role, suspended = @suspended
    WHERE user_id = @targetId AND user_id <> @actorId AND EXISTS (
      SELECT 1 FROM users WHERE user_id = @actorId AND role = 'admin' AND suspended = 0
    )
  `).run({ actorId, targetId, role, suspended: Number(suspended) }).changes;
}

function grantAdmin(email) {
  return db.prepare(`
    UPDATE users SET role = 'admin', session_version = session_version + (role <> 'admin')
    WHERE email = ? AND suspended = 0
  `).run(email).changes;
}

module.exports = {
  createUser, getUserById, authenticate, updateUser, listUsers, countUsers, updateAccess, grantAdmin,
};
