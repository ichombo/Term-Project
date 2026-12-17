const db = require("../db/database");
const { findProduct } = require("../data/products");

const maximumQuantity = 99;

function getItems(userId, guestCart = {}) {
  if (userId) {
    return db.prepare(`
      SELECT product_slug AS slug, quantity FROM cart_items WHERE user_id = ?
      ORDER BY rowid
    `).all(userId);
  }

  return Object.entries(guestCart)
    .filter(([slug, quantity]) => findProduct(slug) && Number.isInteger(quantity) && quantity > 0)
    .map(([slug, quantity]) => ({ slug, quantity }));
}

function addItem(userId, guestCart, slug, quantity = 1) {
  if (userId) {
    db.prepare(`
      INSERT INTO cart_items (user_id, product_slug, quantity) VALUES (?, ?, ?)
      ON CONFLICT (user_id, product_slug) DO UPDATE SET
        quantity = min(cart_items.quantity + excluded.quantity, ?)
    `).run(userId, slug, quantity, maximumQuantity);
    return;
  }

  guestCart[slug] = Math.min((guestCart[slug] || 0) + quantity, maximumQuantity);
}

function setQuantity(userId, guestCart, slug, quantity) {
  if (userId) {
    return db.prepare(`
      UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_slug = ?
    `).run(quantity, userId, slug).changes;
  }
  if (!Object.hasOwn(guestCart, slug)) return 0;
  guestCart[slug] = quantity;
  return 1;
}

function removeItem(userId, guestCart, slug) {
  if (userId) {
    return db.prepare("DELETE FROM cart_items WHERE user_id = ? AND product_slug = ?")
      .run(userId, slug).changes;
  }
  delete guestCart[slug];
  return 1;
}

function clear(userId, guestCart) {
  if (userId) {
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(userId);
  } else {
    for (const slug of Object.keys(guestCart)) delete guestCart[slug];
  }
}

function mergeGuestCart(userId, guestCart) {
  const merge = db.transaction(() => {
    for (const [slug, quantity] of Object.entries(guestCart)) {
      if (findProduct(slug) && Number.isInteger(quantity) && quantity > 0) {
        addItem(userId, {}, slug, Math.min(quantity, maximumQuantity));
      }
    }
  });
  merge();
}

module.exports = { maximumQuantity, getItems, addItem, setQuantity, removeItem, clear, mergeGuestCart };
