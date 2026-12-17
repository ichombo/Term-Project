const express = require("express");
const path = require("path");
const { products, categories, findProduct } = require("./data/products");
const { cart } = require("./data/account");
const store = require("./models/store");
const accountRoutes = require("./routes/account");
const adminRoutes = require("./routes/admin");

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

// ---------- Cart ----------

// /cart?add=phoenix-violin shows the cart with that instrument added
app.get("/cart", (req, res) => {
  const items = cart.map((item) => ({ ...findProduct(item.slug), quantity: item.quantity }));
  const added = findProduct(req.query.add);

  if (added) {
    const existing = items.find((item) => item.slug === added.slug);
    if (existing) {
      existing.quantity += 1;
    } else {
      items.unshift({ ...added, quantity: 1 });
    }
  }

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  res.render("cart", { title: "Cart", items, added, subtotal, itemCount });
});

app.listen(PORT, () => {
  console.log(`ETHEREAL running at http://localhost:${PORT}`);
});
