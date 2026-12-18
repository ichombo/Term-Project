# ETHEREAL — Term Project

ETHEREAL is a fictional online store for magical musical instruments. Each instrument has a superpower that the player unlocks through music, and the power grows stronger as the player masters the instrument.

## Members
- Susana Zavala
- Cristian Barbosa Chombo

---

## Features

- **Home page** with a hero section and a selection of featured instruments
- **Shop** with all 25 instruments, category filters, and a live search by name, power, or instrument type
- **Product pages** with the instrument's power, description, type, difficulty, price, a three-level "mastery path," and related instruments from the same category
- **Illustrated artwork** for every instrument, each in its own glow color
- **Sticky navigation bar** with a glass effect, a cart icon, and the current page highlighted
- **Cart** page with an order summary ("Add to cart" on any product page adds it)
- **Profile** with Orders, Wishlist, and Settings pages
- **Login** and **Create account** pages
- **Admin dashboard** with account access, featured instruments, and storefront settings
- **Responsive layout** for desktop, tablet, and phone

Accounts, profile settings, wishlists, signed-in carts, and simulated orders are stored in SQLite.

## Built With

- [Node.js](https://nodejs.org/) and [Express](https://expressjs.com/) for the server and page routes
- [Pug](https://pugjs.org/) for HTML templates
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), [bcryptjs](https://github.com/dcodeIO/bcrypt.js), and [express-session](https://expressjs.com/en/resources/middleware/session.html) for account storage and sign-in
- Plain CSS and JavaScript (no front-end framework)
- [Google Fonts](https://fonts.google.com/) for typography and [Material Symbols](https://fonts.google.com/icons) for icons

## Getting Started

You need [Node.js](https://nodejs.org/) version 22 or newer.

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

## Deploy on Vercel

1. Import the project into Vercel as an Express app. [Express on Vercel](https://vercel.com/docs/frameworks/backend/express)
2. Connect a [Turso database](https://vercel.com/marketplace/tursocloud/database) to the Vercel project. The integration sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for the selected environments.
3. Set a private, random `SESSION_SECRET` in the Vercel environment. Set `ETHEREAL_ADMINS_JSON` privately if the deployment needs administrator access. [Vercel environment variables](https://vercel.com/docs/environment-variables)
4. Deploy the app. The server applies the SQLite migrations on first use. The hosted database starts fresh, and sessions are stored there so sign-in works across Vercel instances.

## Account Backend

- Pug forms use `POST`. Express validates on the server, redisplays errors with the submitted name and email, and redirects after successful changes.
- Local development creates `db/app.db`, which Git ignores. Vercel uses hosted SQLite. Models use parameterized SQL and store bcrypt password hashes.
- Sessions protect the profile pages. Each wishlist item belongs to a user through a SQLite foreign key. Save an instrument from its product page and remove it from your wishlist. Local sessions reset when the server restarts.

## Pages

| Page | Address | Template |
|---|---|---|
| Home | `/` | `index.pug` |
| Shop (all instruments) | `/shop` | `shop.pug` |
| Shop (one category) | `/shop?category=strings` | `shop.pug` |
| Product (25 pages) | `/products/phoenix-violin` | `products/product.pug` |
| Cart | `/cart` | `cart.pug` |
| Checkout | `/checkout` | `checkout.pug` |
| Profile | `/profile` | `profile.pug` |
| Orders | `/profile/orders` | `profile/orders.pug` |
| Wishlist | `/profile/wishlist` | `profile/wishlist.pug` |
| Account settings | `/profile/settings` | `profile/settings.pug` |
| Login | `/login` | `login.pug` |
| Create account | `/register` | `register.pug` |
| Admin dashboard | `/admin` | `admin/index.pug` |
| Registered users | `/admin/users` | `admin/users.pug` |
| Featured instruments | `/admin/catalog` | `admin/catalog.pug` |
| Store settings | `/admin/settings` | `admin/settings.pug` |

Templates are in `views/`. Shop categories are `strings`, `wind`, `keyboard`, `percussion`, and `special`.

## Admin Dashboard

The store operator provisions administrator accounts from the server terminal using private configuration. Sign in with your provisioned account and open **Admin** in the navigation or visit `/admin`.

- **Users** lets you search by name or email, view roles, and suspend or reactivate accounts. A change in status ends the account's existing sessions. Ask another administrator to change your own status.
- **Catalog** controls which instruments appear in the home page's featured section.
- **Store settings** controls new registrations, the storefront announcement, and the support email link. Pausing registration keeps sign-in available for existing customers.

## Project Structure

```
app.js                      Express server and page routes
data/
  products.js               All products and categories
db/
  database.js               Local SQLite and hosted Turso connections
  schema.sql                Users and wishlist tables
  migrations/               Database upgrades
middleware/
  account-access.js         Shared sign-in and form checks
  session-store.js          Persistent sessions for hosted SQLite
models/
  users.js                  Account queries and password hashing
  wishlist.js               Wishlist queries scoped by user
  store.js                  Store settings and featured products
  cart.js                   Guest and customer cart operations
  orders.js                 Checkout and order history
routes/
  account.js                Session, profile, and form routes
  admin.js                  Administration pages and updates
  commerce.js               Cart and checkout routes
scripts/
  grant-admin.js            Provisions a configured administrator account
public/
  css/style.css             All site styles (design tokens at the top)
  js/shop.js                Live search on the shop page (the only browser JavaScript)
  images/products/          One illustration per product (named after its slug)
  images/logo/              Logo emblem and browser-tab icons (favicon)
views/                    Pug templates
  layout.pug              Shared page layout (head, navbar, footer)
  index.pug               Home page
  shop.pug                Shop page
  cart.pug                Shopping cart
  login.pug               Login page
  register.pug            Create account page
  profile.pug             Profile overview
  products/
    product.pug           Product page (one template for all 25 products)
  profile/
    orders.pug            Order history
    wishlist.pug          Saved instruments
    settings.pug          Account settings form
  admin/                  Dashboard, users, catalog, and store settings
  partials/
    navbar.pug            Navigation bar
    product-card.pug      Reusable product card
    profile-nav.pug       Tabs shared by the profile pages
```

The server blocks direct access to the `.pug` files, so visitors only ever see the finished HTML pages.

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

- Checkout records simulated orders. The app collects no payment information or charges.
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

### Logo: Sol de Dos Mundos (Sun of Two Worlds)

The logo emblem blends Mexican and Ecuadorian traditions:

- **Mexico:** the radial rings and rays of the Mexica Sun Stone, in marigold and rosa mexicano
- **Ecuador:** the chakana, the Andean stepped cross that links the worlds, in turquoise
- **ETHEREAL:** the four-point star from the home page, at the center

| **Logo color** | **Value** |
|---|---|
| Marigold | `#F5A524` |
| Rosa mexicano | `#FF3E9A` |
| Andean turquoise | `#2EC4B6` |
| ETHEREAL violet | `#A78BFA` |

Files are in [`public/images/logo/`](public/images/logo/): `ethereal-emblem.svg` (navbar logo), and `favicon.svg`, `favicon.ico`, and `apple-touch-icon.png` (a simplified version for browser tabs and phone home screens).
