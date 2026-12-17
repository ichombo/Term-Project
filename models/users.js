const bcrypt = require("bcryptjs");
const db = require("../db/database");

function createUser(name, email, password) {
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
  `).run(name, email, passwordHash);
  return result.lastInsertRowid;
}

function getUserById(userId) {
  return db.prepare(`
    SELECT user_id AS id, name, email, newsletter, mastery_tips AS masteryTips,
           created_at AS createdAt
    FROM users WHERE user_id = ?
  `).get(userId);
}

function authenticate(email, password) {
  const user = db.prepare(`
    SELECT user_id AS id, password_hash AS passwordHash FROM users WHERE email = ?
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

module.exports = { createUser, getUserById, authenticate, updateUser };
