// Sample account data for the front-end mockup.
// Nothing here is saved — every visitor sees the same example account.

const account = {
  name: "Susana Zavala",
  email: "susana@example.com",
  initials: "S",
  memberSince: "March 2026",
};

// Orders list product slugs from data/products.js
const orders = [
  { number: "ETH-10428", date: "November 18, 2026", status: "Processing", items: ["star-keytar"] },
  { number: "ETH-10377", date: "October 2, 2026", status: "Shipped", items: ["echo-flute", "celestial-chimes"] },
  { number: "ETH-10215", date: "August 21, 2026", status: "Delivered", items: ["lunar-ukulele"] },
];

const wishlist = ["phoenix-violin", "infinity-organ", "shadow-cello", "harmony-harp"];

const cart = [
  { slug: "celestial-guitar", quantity: 1 },
  { slug: "stardust-tambourine", quantity: 2 },
];

module.exports = { account, orders, wishlist, cart };
