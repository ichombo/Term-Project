const express = require("express");
const cart = require("../models/cart");
const orders = require("../models/orders");
const { findProduct } = require("../data/products");
const { requireFormToken, formValue } = require("../middleware/account-access");

const router = express.Router();

async function cartDetails(req) {
  const items = await cart.getItems(req.activeUserId, req.session.cart);
  return items.map(({ slug, quantity }) => {
    const product = findProduct(slug);
    return product ? { ...product, quantity } : null;
  }).filter(Boolean);
}

function getCartOwner(req) {
  if (!req.activeUserId) req.session.cart ||= {};
  return req.activeUserId;
}

function countItems(items) {
  return items.reduce((count, item) => count + item.quantity, 0);
}

async function showCart(req, res, added) {
  const items = await cartDetails(req);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  res.set("Cache-Control", "no-store");
  return res.render("cart", { title: "Cart", items, added, subtotal, itemCount });
}

function checkoutErrors(name, email) {
  const errors = [];
  if (!name || name.length > 100) errors.push("Enter a name between 1 and 100 characters.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Enter a valid email address.");
  }
  return errors;
}

router.get("/cart", (req, res) => {
  const added = req.session.cartNotice;
  delete req.session.cartNotice;
  return showCart(req, res, added);
});

router.post("/cart/items", requireFormToken, async (req, res) => {
  const slug = formValue(req.body, "slug");
  const product = findProduct(slug);
  const quantityText = formValue(req.body, "quantity") || "1";
  const quantity = Number(quantityText);
  if (!product || !/^\d+$/.test(quantityText) || !Number.isInteger(quantity) || quantity < 1 || quantity > cart.maximumQuantity) {
    return res.status(400).send("Choose a valid instrument and quantity between 1 and 99.");
  }

  const userId = getCartOwner(req);
  await cart.addItem(userId, req.session.cart, product.slug, quantity);
  req.session.cartNotice = product.name;
  res.redirect(303, "/cart");
});

router.post("/cart/items/:slug", requireFormToken, async (req, res) => {
  const product = findProduct(req.params.slug);
  const quantityText = formValue(req.body, "quantity");
  const quantity = Number(quantityText);
  if (!product || !/^\d+$/.test(quantityText) || !Number.isInteger(quantity) || quantity < 1 || quantity > cart.maximumQuantity) {
    return res.status(400).send("Choose a quantity between 1 and 99.");
  }

  const userId = getCartOwner(req);
  if (!(await cart.setQuantity(userId, req.session.cart, product.slug, quantity))) {
    return res.status(404).send("That instrument is not in your cart.");
  }
  res.redirect(303, "/cart");
});

router.post("/cart/items/:slug/delete", requireFormToken, async (req, res) => {
  if (!findProduct(req.params.slug)) return res.status(404).send("Instrument not found.");
  await cart.removeItem(getCartOwner(req), req.session.cart, req.params.slug);
  res.redirect(303, "/cart");
});

router.get("/checkout", async (req, res) => {
  const items = await cartDetails(req);
  if (!items.length) return res.redirect(303, "/cart");
  const user = res.locals.currentUser;
  res.set("Cache-Control", "no-store");
  res.render("checkout", {
    title: "Checkout",
    items,
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    itemCount: countItems(items),
    values: req.session.checkoutValues || {
      name: user?.name || "",
      email: user?.email || "",
    },
    errors: [],
  });
});

router.post("/checkout", requireFormToken, async (req, res) => {
  const items = await cartDetails(req);
  if (!items.length) return res.redirect(303, "/cart");

  const user = res.locals.currentUser;
  const name = (user?.name || formValue(req.body, "name")).trim();
  const email = (user?.email || formValue(req.body, "email")).trim().toLowerCase();
  const errors = checkoutErrors(name, email);
  if (errors.length) {
    req.session.checkoutValues = { name, email };
    return res.status(400).render("checkout", {
      title: "Checkout", items,
      subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      itemCount: countItems(items),
      values: { name, email }, errors,
    });
  }

  const orderId = await orders.createOrder({ userId: req.activeUserId, name, email, items });
  if (!req.activeUserId) await cart.clear(null, req.session.cart);
  delete req.session.checkoutValues;
  const order = await orders.getOrder(orderId);
  order.date = new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  }).format(new Date(order.createdAt));
  order.items = order.items.map((item) => ({ ...item, product: findProduct(item.slug) }));
  res.set("Cache-Control", "no-store");
  res.status(201).render("checkout/confirmation", { title: "Order confirmed", order });
});

module.exports = router;
