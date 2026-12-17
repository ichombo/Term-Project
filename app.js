const express = require("express");
const path = require("path");
const { products, categories } = require("./data/products");
const { account, orders, wishlist, cart } = require("./data/account");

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

// Lets the navbar highlight the page you're on
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

const findProduct = (slug) => products.find((p) => p.slug === slug);

// ---------- Home and shop ----------

app.get("/", (req, res) => {
  res.render("index", {
    title: "Home",
    featuredProducts: products.filter((p) => p.featured),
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

// ---------- Account ----------

// ---------- Account ----------

// Display the login page
app.get("/login", (req, res) => {
  res.render("login", {
    title: "Login",
  });
});

// Handle the login form
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  // Check that both fields were submitted
  if (!email || !password) {
    return res.status(400).render("login", {
      title: "Login",
      error: "Please enter your email and password.",
      email,
    });
  }

  // For now, we are only checking that the form was submitted.
  // We will check the actual account and password after adding SQLite.
  res.send("Login form submitted successfully!");
});

// Display the registration page
app.get("/register", (req, res) => {
  res.render("register", {
    title: "Create account",
  });
});

// Handle the registration form
app.post("/register", (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  console.log(req.body);

  // Check that all fields were submitted
  if (!name || !email || !password || !confirmPassword) {
    return res.status(400).render("register", {
      title: "Create account",
      error: "Please complete all fields.",
      name,
      email,
    });
  }

  // Make sure both passwords match
  if (password !== confirmPassword) {
    return res.status(400).render("register", {
      title: "Create account",
      error: "Your passwords do not match.",
      name,
      email,
    });
  }

  // For now, we are only checking that the form was submitted.
  // We will save the account in SQLite in a later step.
  res.send("Registration form submitted successfully!");
});

app.get("/profile", (req, res) => {
  res.render("profile", {
    title: "Profile",
    account,
    orderCount: orders.length,
    wishlistCount: wishlist.length,
    activeTab: "overview",
  });
});

app.get("/profile/orders", (req, res) => {
  const orderDetails = orders.map((order) => {
    const items = order.items.map(findProduct);
    const total = items.reduce((sum, item) => sum + item.price, 0);
    return { ...order, items, total };
  });

  res.render("profile/orders", { title: "My orders", orders: orderDetails, activeTab: "orders" });
});

app.get("/profile/wishlist", (req, res) => {
  res.render("profile/wishlist", {
    title: "Wishlist",
    products: wishlist.map(findProduct),
    activeTab: "wishlist",
  });
});

app.get("/profile/settings", (req, res) => {
  res.render("profile/settings", {
    title: "Account settings",
    account,
    saved: req.query.saved === "1",
    activeTab: "settings",
  });
});

// Demo only: shows a "saved" message but stores nothing
app.post("/profile/settings", (req, res) => {
  res.redirect("/profile/settings?saved=1");
});

app.listen(PORT, () => {
  console.log(`ETHEREAL running at http://localhost:${PORT}`);
});
