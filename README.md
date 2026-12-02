# ETHEREAL — Term Project

ETHEREAL is a fictional online store for magical musical instruments. Each instrument has a superpower that the player unlocks through music, and the power grows stronger as the player masters the instrument.

## Members
- Susana Zavala
- Cristian Barbosa Chombo

---

## Features

- **Home page** with a hero section and four featured instruments
- **Shop** with all 25 instruments, category filters, and a live search by name, power, or instrument type
- **Product pages** with the instrument's power, description, type, difficulty, price, a three-level "mastery path," and related instruments from the same category
- **Illustrated artwork** for every instrument, each in its own glow color
- **Sticky navigation bar** with a glass effect and a cart icon
- **Login** and **Profile** pages (front-end mockups)
- **Responsive layout** for desktop, tablet, and phone

## Built With

- [Node.js](https://nodejs.org/) and [Express](https://expressjs.com/) for the server and page routes
- [Pug](https://pugjs.org/) for HTML templates
- Plain CSS and JavaScript (no front-end framework)
- [Google Fonts](https://fonts.google.com/) for typography and [Material Symbols](https://fonts.google.com/icons) for icons

## Getting Started

You need [Node.js](https://nodejs.org/) version 20 or newer.

1. Install the dependencies (only needed the first time):
   ```
   npm install
   ```
2. Start the server:
   ```
   npm run dev
   ```
3. Open **http://localhost:3000** in your browser.

`npm run dev` restarts the server automatically when you save a file. Refresh the browser to see your changes. To stop the server, press `Ctrl + C` in the terminal.

> Live Server does not work with this project. The pages are Pug templates, so they need the Express server to turn them into HTML.

## Pages

| Page | Address |
|---|---|
| Home | `/` |
| Shop (all instruments) | `/shop` |
| Shop (one category) | `/shop?category=strings` |
| Product | `/products/phoenix-violin` |
| Profile | `/profile` |
| Login | `/login` |

Category values for the shop: `strings`, `wind`, `keyboard`, `percussion`, `special`.

## Project Structure

```
app.js                    Express server and page routes
data/products.js          All products and categories
public/
  css/style.css           All site styles (design tokens at the top)
  js/shop.js              Live search on the shop page
  images/products/        One illustration per product (named after its slug)
views/
  layout.pug              Shared page layout (head, navbar, footer)
  index.pug               Home page
  shop.pug                Shop page
  product.pug             Product detail page
  profile.pug             Profile page
  login.pug               Login page
  partials/
    navbar.pug            Navigation bar
    product-card.pug      Reusable product card (used on home, shop, and product pages)
```

## The Collection

25 instruments in five categories:

| Category | Instruments |
|---|---|
| String instruments | Celestial Guitar, Phoenix Violin, Mystic Bass, Harmony Harp, Lunar Ukulele |
| Wind instruments | Echo Flute, Solar Trumpet, Nebula Saxophone, Crystal Clarinet, Storm Horn |
| Keyboard instruments | Aura Piano, Star Keytar, Dream Synth, Infinity Organ, Aurora Keys |
| Percussion instruments | Ethereal Drum Set, Cosmic Bongos, Enchanted Xylophone, Thunder Snare, Stardust Tambourine |
| Special instruments | Shadow Cello, Solar Mandolin, Celestial Chimes, Quantum Lyre, Infinity Voice |

### Editing products

All product information lives in [`data/products.js`](data/products.js). Each product looks like this:

```js
{
  slug: "phoenix-violin",          // used in the page address and the image file name
  name: "Phoenix Violin",
  category: "strings",             // strings, wind, keyboard, percussion, or special
  type: "Violin",
  power: "Fire control",
  description: "Creates and controls flames through melodies...",
  price: 1450,
  difficulty: "Advanced",          // Beginner, Intermediate, or Advanced
  glow: "#FF8A5B",                 // accent color for the card and product page
  icon: "local_fire_department",   // Material Symbols icon for the power badge
  featured: true,                  // optional: show on the home page
}
```

- **Images:** each product uses `public/images/products/<slug>.svg`. To use a different picture, add the file to that folder and add an `image` field to the product, for example `image: "/images/products/my-violin.png"`.
- **Icons:** the `icon` must be a [Material Symbols](https://fonts.google.com/icons) name. A new icon name must also be added to the `icon_names` list in [`views/layout.pug`](views/layout.pug), which is kept in A–Z order.

## Current Limitations

- The cart, login, and profile pages are front-end mockups. "Add to cart" and "Log in" do not save anything yet.
- Prices and difficulty levels are placeholders.

---

## Design System v1.0

*Brand and interface reference*

| **Token** | **Value** |
|---|---|
| Background | `#090A0F` |
| Surface | `#11131C` |
| Card | `#1C2030` |
| Primary | `#A78BFA` |
| Secondary | `#D8D5E5` |
| Text | `#F5F3FA` |
| Muted Text | `#A3A3B5` |
| Heading Font | Cormorant Garamond |
| Body Font | Inter |
| Container Width | `1280px` |
| Header Height | `80px` |
| Card Radius | `18px` |
| Button Radius | `6px` |
| Standard Transition | `250ms` |
| Product Columns | 4 desktop / 2 tablet |

Each product also has its own **glow color**, which tints its artwork, power text, and hover effects. The tokens above are defined as CSS variables at the top of [`public/css/style.css`](public/css/style.css).
