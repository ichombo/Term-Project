const db = require("../db/database");
const { products } = require("../data/products");

function getSettings() {
  return db.get(`
    SELECT registration_open AS registrationOpen, announcement, support_email AS supportEmail
    FROM store_settings WHERE id = 1
  `);
}

function updateSettings({ registrationOpen, announcement, supportEmail }) {
  return db.run(`
    UPDATE store_settings SET registration_open = ?, announcement = ?, support_email = ? WHERE id = 1
  `, [Number(registrationOpen), announcement, supportEmail]);
}

async function getCatalog() {
  const rows = await db.all("SELECT product_slug AS slug, featured FROM featured_products");
  const overrides = new Map(rows.map(({ slug, featured }) => [slug, Boolean(featured)]));
  return products.map((product) => ({
    ...product,
    featured: overrides.get(product.slug) ?? Boolean(product.featured),
  }));
}

function setFeatured(slug, featured) {
  return db.run(`
    INSERT INTO featured_products (product_slug, featured) VALUES (?, ?)
    ON CONFLICT (product_slug) DO UPDATE SET featured = excluded.featured
  `, [slug, Number(featured)]);
}

module.exports = { getSettings, updateSettings, getCatalog, setFeatured };
