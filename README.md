# ShopWave — E-Commerce Store

A full-featured e-commerce application built with Express.js, SQLite, and vanilla HTML/CSS/JS.

## Features
- 🛍️ Product listings with search, filter by category, and sort
- 🔍 Product detail pages with quantity selector
- 🛒 Shopping cart (persists in localStorage)
- 👤 User registration & login (bcrypt hashed passwords, session-based auth)
- 📦 Order placement with stock management
- 📋 Order history per user
- 💾 SQLite database (no external DB setup needed)

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Seed the database with products
```bash
npm run seed
```

### 3. Start the server
```bash
npm start
```

### 4. Open in browser
Visit: http://localhost:3000

For development with auto-reload:
```bash
npm run dev
```

## Project Structure
```
ecommerce/
├── server.js           # Express app entry point
├── seed.js             # Database seed with 12 products
├── models/
│   └── database.js     # SQLite setup & table creation
├── routes/
│   ├── auth.js         # Register, login, logout
│   ├── products.js     # Product listing & detail
│   └── orders.js       # Order placement & history
├── middleware/
│   └── auth.js         # Session auth guards
└── public/
    ├── index.html      # Single-page app
    ├── css/style.css   # Full dark-theme styles
    └── js/app.js       # Frontend logic
```

## API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Sign in
- `POST /api/auth/logout` — Sign out
- `GET /api/auth/me` — Current user

### Products
- `GET /api/products` — List products (query: category, search, page, limit)
- `GET /api/products/categories` — All categories
- `GET /api/products/:id` — Product detail

### Orders
- `POST /api/orders` — Place order (auth required)
- `GET /api/orders/my` — User's orders (auth required)
- `GET /api/orders/:id` — Order detail (auth required)
