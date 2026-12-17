const express = require("express");
const path = require("path");
const { products, categories, findProduct } = require("./data/products");
const store = require("./models/store");
const accountRoutes = require("./routes/account");
const adminRoutes = require("./routes/admin");
const commerceRoutes = require("./routes/commerce");

const app = express();
const PORT = process.env.PORT || 3000;

// Pug templates live in public/views
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "public", "views"));

// Don't let visitors download the raw .pug template files
app.use("/views", (req, res) => res.status(404).send("Not found"));

// Some browsers always ask for /favicon.ico, so point them to the logo folder
app.get("/favicon.ico", (req, res) => res.redirect(301, "/images/logo/favicon.ico"));
app.use(express.static(path.join(__dirname, "public")));

// Allows Express to read information submitted through forms
app.use(express.urlencoded({ extended: false }));

// Available in every Pug template: formatPrice(1280) -> "$1,280"
app.locals.formatPrice = (price) => "$" + price.toLocaleString("en-US");

app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.storeSettings = store.getSettings();
  next();
});

app.use(accountRoutes);
app.use(commerceRoutes);
app.use("/admin", adminRoutes);

// ---------- Home and shop ----------

app.get("/", (req, res) => {
  res.render("index", {
    title: "Home",
    featuredProducts: store.getCatalog().filter((product) => product.featured),
  });
});

// /shop shows everything; /shop?category=strings shows one category
app.get("/shop", (req, res) => {
  const activeCategory = categories.find((c) => c.slug === req.query.category);
  const shownProducts = activeCategory
    ? products.filter((p) => p.category === activeCategory.slug)
    : products;

  res.render("shop", {
    title: activeCategory ? activeCategory.name : "Shop",
    products: shownProducts,
    categories,
    activeCategory,
    totalCount: products.length,
  });
});

app.get("/products/:slug", (req, res) => {
  const product = findProduct(req.params.slug);
  if (!product) {
    return res.status(404).send("Product not found");
  }

  const relatedProducts = products.filter(
    (p) => p.category === product.category && p.slug !== product.slug
  );

  res.render("products/product", { title: product.name, product, relatedProducts });
});

app.listen(PORT, () => {
  console.log(`ETHEREAL running at http://localhost:${PORT}`);
});
