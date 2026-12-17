const express = require("express");
const users = require("../models/users");
const store = require("../models/store");
const { findProduct } = require("../data/products");
const { requireLogin, requireFormToken, formValue } = require("../middleware/account-access");

const router = express.Router();

router.use(requireLogin, (req, res, next) => {
  if (res.locals.currentUser.role !== "admin") {
    return res.status(403).send("Administrator access is required.");
  }
  if (req.method === "GET" && req.session.adminNotice) {
    res.locals.notice = req.session.adminNotice;
    delete req.session.adminNotice;
  }
  next();
});

router.get("/", (req, res) => {
  const catalog = store.getCatalog();
  res.render("admin/index", {
    title: "Admin dashboard",
    activeSection: "overview",
    counts: users.countUsers(),
    featuredCount: catalog.filter((product) => product.featured).length,
    catalogCount: catalog.length,
  });
});

function renderUsers(res, query, errors) {
  return res.render("admin/users", {
    title: "Registered users", activeSection: "users", users: users.listUsers(query), query, errors,
  });
}

router.get("/users", (req, res) => {
  renderUsers(res, formValue(req.query, "q").trim().slice(0, 254));
});

router.post("/users/:id/access", requireFormToken, (req, res) => {
  const actorId = res.locals.currentUser.id;
  const id = Number(req.params.id);
  const query = formValue(req.body, "q").trim().slice(0, 254);
  if (!Number.isSafeInteger(id) || id < 1 || !users.getUserById(id)) {
    return renderUsers(res.status(404), query, ["That account could not be found."]);
  }
  if (id === actorId) {
    return renderUsers(res.status(403), query, ["Another administrator must change your access."]);
  }

  const role = formValue(req.body, "role");
  const status = formValue(req.body, "status");
  if (!["customer", "admin"].includes(role) || !["active", "suspended"].includes(status)) {
    return renderUsers(res.status(400), query, ["Choose a valid role and account status."]);
  }
  if (!users.updateAccess(actorId, id, role, status === "suspended")) {
    return res.status(403).send("Administrator access is required.");
  }

  req.session.adminNotice = "Account access updated.";
  const search = query ? `?${new URLSearchParams({ q: query })}` : "";
  res.redirect(303, `/admin/users${search}`);
});

router.get("/catalog", (req, res) => {
  res.render("admin/catalog", {
    title: "Catalog", activeSection: "catalog", products: store.getCatalog(),
  });
});

router.post("/catalog/:slug/featured", requireFormToken, (req, res) => {
  const product = findProduct(req.params.slug);
  if (!product) return res.status(404).send("Instrument not found.");
  const featured = formValue(req.body, "featured");
  if (featured !== "yes" && featured !== "no") return res.status(400).send("Choose a featured status.");

  store.setFeatured(product.slug, featured === "yes");
  req.session.adminNotice = featured === "yes"
    ? `${product.name} is now featured.`
    : `${product.name} was removed from featured instruments.`;
  res.redirect(303, "/admin/catalog");
});

function renderSettings(res, values, errors) {
  return res.render("admin/settings", {
    title: "Store settings", activeSection: "settings", values, errors,
  });
}

router.get("/settings", (req, res) => {
  renderSettings(res, res.locals.storeSettings);
});

router.post("/settings", requireFormToken, (req, res) => {
  const values = {
    registrationOpen: formValue(req.body, "registrationOpen") === "on",
    announcement: formValue(req.body, "announcement").trim(),
    supportEmail: formValue(req.body, "supportEmail").trim(),
  };
  const { announcement, supportEmail } = values;
  const errors = [];
  if (announcement.length > 200) errors.push("Keep the announcement to 200 characters or fewer.");
  if (supportEmail && (supportEmail.length > 254 || !/^[^\s@]+@[a-z0-9.-]+\.[a-z0-9-]+$/i.test(supportEmail))) {
    errors.push("Enter a valid support email address.");
  }
  if (errors.length) return renderSettings(res.status(400), values, errors);

  store.updateSettings(values);
  req.session.adminNotice = "Store settings saved.";
  res.redirect(303, "/admin/settings");
});

module.exports = router;
