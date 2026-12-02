const express = require("express");
const path = require("path");
const { products, categories } = require("./data/products");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Available in every Pug template: formatPrice(1280) -> "$1,280"
app.locals.formatPrice = (price) => "$" + price.toLocaleString("en-US");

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
  const product = products.find((p) => p.slug === req.params.slug);
  if (!product) {
    return res.status(404).send("Product not found");
  }

  const relatedProducts = products.filter(
    (p) => p.category === product.category && p.slug !== product.slug
  );

  res.render("product", { title: product.name, product, relatedProducts });
});

app.get("/profile", (req, res) => {
  res.render("profile", { title: "Profile" });
});

app.get("/login", (req, res) => {
  res.render("login", { title: "Login" });
});

app.listen(PORT, () => {
  console.log(`ETHEREAL running at http://localhost:${PORT}`);
});
