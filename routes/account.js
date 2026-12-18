const express = require("express");
const session = require("express-session");
const { randomBytes } = require("node:crypto");
const { promisify } = require("node:util");
const { hosted, isVercel } = require("../db/database");
const users = require("../models/users");
const wishlist = require("../models/wishlist");
const cart = require("../models/cart");
const orders = require("../models/orders");
const { getAdminIdentity } = require("../config/admins");
const { requireLogin, requireFormToken, formValue } = require("../middleware/account-access");
const { SessionStore, sessionLifetime } = require("../middleware/session-store");
const { findProduct } = require("../data/products");

const router = express.Router();
const sessionCookie = "ethereal.sid";

router.use(session({
  name: sessionCookie,
  secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  store: hosted ? new SessionStore() : undefined,
  cookie: { httpOnly: true, sameSite: "lax", secure: isVercel ? true : "auto", maxAge: hosted ? sessionLifetime : null },
}));

router.use(async (req, res, next) => {
  req.session.formToken ||= randomBytes(32).toString("hex");
  res.locals.formToken = req.session.formToken;
  if (req.session.userId) {
    res.set("Cache-Control", "no-store");
    const user = await users.getUserById(req.session.userId);
    if (user && !user.suspended && user.sessionVersion === req.session.userVersion) {
      req.activeUserId = user.id;
      res.locals.currentUser = user;
      res.locals.adminEmailLocked = Boolean(getAdminIdentity(user.email));
    }
  }
  next();
});

function showAccountForm(req, res, template, form) {
  req.session.formToken ||= randomBytes(32).toString("hex");
  res.set("Cache-Control", "no-store");
  return res.render(template, { ...form, formToken: req.session.formToken });
}

async function startSession(req, res, userId) {
  const user = await users.getUserById(userId);
  if (!user || user.suspended) return res.redirect(303, "/login");
  const guestCart = { ...(req.session.cart || {}) };
  // Rotate the session ID after authentication.
  await promisify(req.session.regenerate).call(req.session);
  await cart.mergeGuestCart(userId, guestCart);
  req.session.userId = userId;
  req.session.userVersion = user.sessionVersion;
  req.session.formToken = randomBytes(32).toString("hex");
  await promisify(req.session.save).call(req.session);
  return res.redirect(303, user.role === "admin" ? "/admin" : "/profile");
}

function profileErrors({ name, email }) {
  const errors = [];
  if (!name || name.length > 100) errors.push("Enter a name between 1 and 100 characters.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Enter a valid email address.");
  }
  return errors;
}

function isDuplicateEmail(error) {
  return error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.extendedCode === "SQLITE_CONSTRAINT_UNIQUE" ||
    (error.code === "SQLITE_CONSTRAINT" && error.message.includes("UNIQUE constraint failed: users.email"));
}

function showRegistrationClosed(res) {
  return res.status(403).render("register", { title: "Create account", registrationClosed: true });
}

function requireRegistrationOpen(req, res, next) {
  if (!res.locals.storeSettings.registrationOpen) return showRegistrationClosed(res);
  next();
}

router.get("/register", requireRegistrationOpen, (req, res) => {
  showAccountForm(req, res, "register", { title: "Create account", errors: [], values: {} });
});

router.post("/register", requireRegistrationOpen, requireFormToken, async (req, res) => {
  const name = formValue(req.body, "name").trim();
  const email = formValue(req.body, "email").trim().toLowerCase();
  const password = formValue(req.body, "password");
  const confirmPassword = formValue(req.body, "confirmPassword");
  const errors = profileErrors({ name, email });
  if (getAdminIdentity(email)) errors.push("That email is unavailable.");
  if (!users.validPassword(password)) errors.push("Use at least 8 characters and at most 72 bytes for your password.");
  if (password !== confirmPassword) errors.push("Your passwords do not match.");

  if (errors.length === 0) {
    try {
      const userId = await users.createUser(name, email, password);
      if (!userId) return showRegistrationClosed(res);
      return startSession(req, res, userId);
    } catch (error) {
      if (!isDuplicateEmail(error)) throw error;
      errors.push("That email is unavailable.");
    }
  }

  res.status(400).render("register", { title: "Create account", errors, values: { name, email } });
});

router.get("/login", (req, res) => {
  showAccountForm(req, res, "login", { title: "Login", errors: [], values: {} });
});

router.post("/login", requireFormToken, async (req, res) => {
  const email = formValue(req.body, "email").trim().toLowerCase();
  const password = formValue(req.body, "password");
  if (!email || !password) {
    return res.status(400).render("login", {
      title: "Login", errors: ["Enter your email and password."], values: { email },
    });
  }

  const userId = await users.authenticate(email, password);
  if (!userId) {
    return res.status(401).render("login", {
      title: "Login", errors: ["Invalid email or password."], values: { email },
    });
  }
  return startSession(req, res, userId);
});

router.post("/logout", requireLogin, requireFormToken, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(sessionCookie);
    res.redirect(303, "/login");
  });
});

router.use("/profile", requireLogin);

router.get("/profile", async (req, res) => {
  const account = res.locals.currentUser;
  const [orderCount, savedItems] = await Promise.all([orders.countUserOrders(account.id), wishlist.getItems(account.id)]);
  res.render("profile", {
    title: "Profile",
    account,
    initials: Array.from(account.name)[0],
    memberSince: new Intl.DateTimeFormat("en-US", {
      month: "long", year: "numeric", timeZone: "UTC",
    }).format(new Date(account.createdAt)),
    orderCount,
    wishlistCount: savedItems.filter(({ slug }) => findProduct(slug)).length,
    activeTab: "overview",
  });
});

router.get("/profile/orders", async (req, res) => {
  const orderDetails = (await orders.getUserOrders(req.session.userId)).map((order) => ({
    ...order,
    date: new Intl.DateTimeFormat("en-US", {
      year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
    }).format(new Date(order.createdAt)),
    items: order.items.map((item) => ({ ...item, product: findProduct(item.slug) })),
  }));
  res.render("profile/orders", { title: "My orders", orders: orderDetails, activeTab: "orders" });
});

router.get("/profile/wishlist", async (req, res) => {
  const products = (await wishlist.getItems(req.session.userId)).map(({ slug }) => findProduct(slug));
  res.render("profile/wishlist", {
    title: "Wishlist", products: products.filter(Boolean), activeTab: "wishlist",
  });
});

router.post("/profile/wishlist", requireFormToken, async (req, res) => {
  const product = findProduct(formValue(req.body, "slug"));
  if (!product) return res.status(400).send("Choose an instrument from the shop.");
  await wishlist.addItem(req.session.userId, product.slug);
  res.redirect(303, "/profile/wishlist");
});

router.post("/profile/wishlist/:slug/delete", requireFormToken, async (req, res) => {
  await wishlist.removeItem(req.session.userId, req.params.slug);
  res.redirect(303, "/profile/wishlist");
});

router.get("/profile/settings", (req, res) => {
  const saved = Boolean(req.session.settingsSaved);
  delete req.session.settingsSaved;
  res.render("profile/settings", {
    title: "Account settings", values: res.locals.currentUser, saved, activeTab: "settings",
  });
});

router.post("/profile/settings", requireFormToken, async (req, res) => {
  const account = res.locals.currentUser;
  const values = {
    name: formValue(req.body, "name").trim(),
    email: formValue(req.body, "email").trim().toLowerCase(),
    newsletter: formValue(req.body, "newsletter") === "on",
    masteryTips: formValue(req.body, "masteryTips") === "on",
  };
  const currentPassword = formValue(req.body, "currentPassword");
  const newPassword = formValue(req.body, "newPassword");
  const errors = profileErrors(values);
  if (values.email !== account.email && (res.locals.adminEmailLocked || getAdminIdentity(values.email))) {
    errors.push("That email change is unavailable.");
  }
  if (newPassword && !users.validPassword(newPassword)) {
    errors.push("Use at least 8 characters and at most 72 bytes for your new password.");
  }
  if (newPassword || values.email !== account.email) {
    if (!currentPassword || (await users.authenticate(account.email, currentPassword)) !== account.id) {
      errors.push("Enter your current password to change your email or password.");
    }
  }

  if (errors.length === 0) {
    try {
      await users.updateUser(account.id, values, newPassword);
      req.session.settingsSaved = true;
      return res.redirect(303, "/profile/settings");
    } catch (error) {
      if (!isDuplicateEmail(error)) throw error;
      errors.push("That email is already registered.");
    }
  }

  res.status(400).render("profile/settings", { title: "Account settings", values, errors, activeTab: "settings" });
});

module.exports = router;
