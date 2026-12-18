const db = require("../db/database");
const { findProduct } = require("../data/products");

const maximumQuantity = 99;
const addItemSql = `
  INSERT INTO cart_items (user_id, product_slug, quantity) VALUES (?, ?, ?)
  ON CONFLICT (user_id, product_slug) DO UPDATE SET
    quantity = min(cart_items.quantity + excluded.quantity, ?)
`;

function getItems(userId, guestCart = {}) {
  if (userId) {
    return db.all(`
      SELECT product_slug AS slug, quantity FROM cart_items WHERE user_id = ?
      ORDER BY rowid
    `, [userId]);
  }

  return Object.entries(guestCart)
    .filter(([slug, quantity]) => findProduct(slug) && Number.isInteger(quantity) && quantity > 0)
    .map(([slug, quantity]) => ({ slug, quantity }));
}

function addItem(userId, guestCart, slug, quantity = 1) {
  if (userId) {
    return db.run(addItemSql, [userId, slug, quantity, maximumQuantity]);
  }

  guestCart[slug] = Math.min((guestCart[slug] || 0) + quantity, maximumQuantity);
}

async function setQuantity(userId, guestCart, slug, quantity) {
  if (userId) {
    const result = await db.run(`
      UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_slug = ?
    `, [quantity, userId, slug]);
    return result.rowsAffected;
  }
  if (!Object.hasOwn(guestCart, slug)) return 0;
  guestCart[slug] = quantity;
  return 1;
}

async function removeItem(userId, guestCart, slug) {
  if (userId) {
    const result = await db.run("DELETE FROM cart_items WHERE user_id = ? AND product_slug = ?", [userId, slug]);
    return result.rowsAffected;
  }
  delete guestCart[slug];
  return 1;
}

function clear(userId, guestCart) {
  if (userId) {
    return db.run("DELETE FROM cart_items WHERE user_id = ?", [userId]);
  } else {
    for (const slug of Object.keys(guestCart)) delete guestCart[slug];
  }
}

function mergeGuestCart(userId, guestCart) {
  const statements = Object.entries(guestCart)
    .filter(([slug, quantity]) => findProduct(slug) && Number.isInteger(quantity) && quantity > 0)
    .map(([slug, quantity]) => ({ sql: addItemSql, args: [userId, slug, Math.min(quantity, maximumQuantity), maximumQuantity] }));
  if (statements.length) return db.batch(statements);
}

module.exports = { maximumQuantity, getItems, addItem, setQuantity, removeItem, clear, mergeGuestCart };
