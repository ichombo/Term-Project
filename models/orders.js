const { randomBytes } = require("node:crypto");
const db = require("../db/database");

const saveOrder = db.transaction(({ userId, name, email, items }) => {
  const orderNumber = `ETH-${Date.now()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const result = db.prepare(`
    INSERT INTO orders (order_number, user_id, customer_name, customer_email)
    VALUES (?, ?, ?, ?)
  `).run(orderNumber, userId || null, name, email);

  const addOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_slug, product_name, unit_price, quantity)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const item of items) {
    addOrderItem.run(result.lastInsertRowid, item.slug, item.name, item.price, item.quantity);
  }

  if (userId) db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(userId);
  return result.lastInsertRowid;
});

function createOrder(details) {
  return saveOrder(details);
}

function getOrder(orderId) {
  const order = db.prepare(`
    SELECT order_id AS id, order_number AS number, customer_name AS customerName,
           customer_email AS customerEmail, status, created_at AS createdAt
    FROM orders WHERE order_id = ?
  `).get(orderId);
  if (!order) return null;
  order.items = db.prepare(`
    SELECT product_slug AS slug, product_name AS name, unit_price AS price, quantity
    FROM order_items WHERE order_id = ? ORDER BY order_item_id
  `).all(orderId);
  order.total = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return order;
}

function getUserOrders(userId) {
  return db.prepare(`
    SELECT order_id AS id, order_number AS number, status, created_at AS createdAt
    FROM orders WHERE user_id = ? ORDER BY created_at DESC, order_id DESC
  `).all(userId).map((order) => getOrder(order.id));
}

function countUserOrders(userId) {
  return db.prepare("SELECT count(*) AS total FROM orders WHERE user_id = ?").get(userId).total;
}

module.exports = { createOrder, getOrder, getUserOrders, countUserOrders };
