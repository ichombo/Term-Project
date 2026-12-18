const { randomBytes } = require("node:crypto");
const db = require("../db/database");

async function createOrder({ userId, name, email, items }) {
  const orderNumber = `ETH-${Date.now()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const statements = [{
    sql: `INSERT INTO orders (order_number, user_id, customer_name, customer_email) VALUES (?, ?, ?, ?)`,
    args: [orderNumber, userId || null, name, email],
  }];
  for (const item of items) {
    statements.push({
      sql: `INSERT INTO order_items (order_id, product_slug, product_name, unit_price, quantity)
            VALUES ((SELECT order_id FROM orders WHERE order_number = ?), ?, ?, ?, ?)`,
      args: [orderNumber, item.slug, item.name, item.price, item.quantity],
    });
  }
  if (userId) statements.push({ sql: "DELETE FROM cart_items WHERE user_id = ?", args: [userId] });
  const [result] = await db.batch(statements);
  return Number(result.lastInsertRowid);
}

const orderQuery = `
  SELECT o.order_id AS id, o.order_number AS number, o.customer_name AS customerName,
         o.customer_email AS customerEmail, o.status, o.created_at AS createdAt,
         i.product_slug AS slug, i.product_name AS name, i.unit_price AS price, i.quantity
  FROM orders o LEFT JOIN order_items i ON i.order_id = o.order_id
`;

function groupOrders(rows) {
  const orders = new Map();
  for (const { slug, name, price, quantity, ...fields } of rows) {
    if (!orders.has(fields.id)) orders.set(fields.id, { ...fields, items: [], total: 0 });
    const order = orders.get(fields.id);
    if (slug !== null) {
      order.items.push({ slug, name, price, quantity });
      order.total += price * quantity;
    }
  }
  return [...orders.values()];
}

async function getOrder(orderId) {
  const rows = await db.all(`${orderQuery} WHERE o.order_id = ? ORDER BY i.order_item_id`, [orderId]);
  return groupOrders(rows)[0] || null;
}

async function getUserOrders(userId) {
  const rows = await db.all(`${orderQuery}
    WHERE o.user_id = ? ORDER BY o.created_at DESC, o.order_id DESC, i.order_item_id`, [userId]);
  return groupOrders(rows);
}

async function countUserOrders(userId) {
  const { total } = await db.get("SELECT count(*) AS total FROM orders WHERE user_id = ?", [userId]);
  return total;
}

module.exports = { createOrder, getOrder, getUserOrders, countUserOrders };
