const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Starter product data — add the remaining instruments here.
const products = [
  {
    slug: "lyre-of-dawn",
    name: "Lyre of Dawn",
    category: "STRINGS",
    power: "Summons morning light",
    price: 240,
    art: "art-strings",
    description: "A seven-string lyre whose first note at sunrise fills any room with warm, golden light.",
  },
  {
    slug: "echo-flute",
    name: "Echo Flute",
    category: "WOODWINDS",
    power: "Speaks with the wind",
    price: 180,
    art: "art-woodwinds",
    description: "Carved from silver birch, this flute carries your melody across valleys and returns it as a whisper.",
  },
  {
    slug: "storm-drum",
    name: "Storm Drum",
    category: "PERCUSSION",
    power: "Calls distant thunder",
    price: 320,
    art: "art-percussion",
    description: "A hand drum with a rumbling voice. Play it slowly and the sky answers.",
  },
  {
    slug: "moonbell",
    name: "Moonbell",
    category: "CHIMES",
    power: "Reveals hidden paths",
    price: 150,
    art: "art-chimes",
    description: "A single crystal bell. Its tone lingers in the air and glows over paths that were hidden before.",
  },
];

app.get("/", (req, res) => {
  res.render("index", { title: "Home", featuredProducts: products.slice(0, 4) });
});

app.get("/shop", (req, res) => {
  res.render("shop", { title: "Shop", products });
});

app.get("/products/:slug", (req, res) => {
  const product = products.find((p) => p.slug === req.params.slug);
  if (!product) {
    return res.status(404).send("Product not found");
  }
  res.render("product", { title: product.name, product });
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
