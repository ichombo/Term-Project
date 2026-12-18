const db = require("../db/database");

function getItems(userId) {
  return db.all(`
    SELECT product_slug AS slug FROM wishlist_items WHERE user_id = ? ORDER BY rowid DESC
  `, [userId]);
}

function addItem(userId, slug) {
  return db.run(`
    INSERT INTO wishlist_items (user_id, product_slug) VALUES (?, ?)
    ON CONFLICT (user_id, product_slug) DO NOTHING
  `, [userId, slug]);
}

function removeItem(userId, slug) {
  return db.run(`
    DELETE FROM wishlist_items WHERE user_id = ? AND product_slug = ?
  `, [userId, slug]);
}

module.exports = { getItems, addItem, removeItem };
