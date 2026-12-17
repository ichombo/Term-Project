const db = require("../db/database");
const { products } = require("../data/products");

function getSettings() {
  return db.prepare(`
    SELECT registration_open AS registrationOpen, announcement, support_email AS supportEmail
    FROM store_settings WHERE id = 1
  `).get();
}

function updateSettings({ registrationOpen, announcement, supportEmail }) {
  db.prepare(`
    UPDATE store_settings SET registration_open = ?, announcement = ?, support_email = ? WHERE id = 1
  `).run(Number(registrationOpen), announcement, supportEmail);
}

function getCatalog() {
  const rows = db.prepare("SELECT product_slug AS slug, featured FROM featured_products").all();
  const overrides = new Map(rows.map(({ slug, featured }) => [slug, Boolean(featured)]));
  return products.map((product) => ({
    ...product,
    featured: overrides.get(product.slug) ?? Boolean(product.featured),
  }));
}

function setFeatured(slug, featured) {
  db.prepare(`
    INSERT INTO featured_products (product_slug, featured) VALUES (?, ?)
    ON CONFLICT (product_slug) DO UPDATE SET featured = excluded.featured
  `).run(slug, Number(featured));
}

module.exports = { getSettings, updateSettings, getCatalog, setFeatured };
