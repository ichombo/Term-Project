const db = require("../db/database");

function getItems(userId) {
  return db.prepare(`
    SELECT product_slug AS slug FROM wishlist_items WHERE user_id = ? ORDER BY rowid DESC
  `).all(userId);
}

function addItem(userId, slug) {
  db.prepare(`
    INSERT INTO wishlist_items (user_id, product_slug) VALUES (?, ?)
    ON CONFLICT (user_id, product_slug) DO NOTHING
  `).run(userId, slug);
}

function removeItem(userId, slug) {
  db.prepare(`
    DELETE FROM wishlist_items WHERE user_id = ? AND product_slug = ?
  `).run(userId, slug);
}

module.exports = { getItems, addItem, removeItem };
