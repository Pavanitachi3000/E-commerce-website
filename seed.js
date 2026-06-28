const { getDb, prepare, exec } = require('./models/database');

const products = [
  { name: 'Wireless Noise-Cancelling Headphones', description: 'Premium sound quality with 30-hour battery life. Features active noise cancellation, Bluetooth 5.0, and foldable design for easy portability.', price: 79.99, stock: 50, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop' },
  { name: 'Mechanical Gaming Keyboard', description: 'RGB backlit mechanical keyboard with tactile switches. N-key rollover, programmable macros, and aluminum frame for durability.', price: 49.99, stock: 30, category: 'Electronics', image: 'https://images.unsplash.com/photo-1561112078-7d24e04c3407?w=400&h=400&fit=crop' },
  { name: 'Ergonomic Office Chair', description: 'Lumbar support, adjustable armrests, breathable mesh back. Designed for long working hours with full postural support.', price: 199.99, stock: 15, category: 'Furniture', image: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=400&h=400&fit=crop' },
  { name: 'Stainless Steel Water Bottle', description: 'Double-wall insulated, keeps drinks cold 24h, hot 12h. BPA-free, leak-proof lid, 32oz capacity.', price: 24.99, stock: 100, category: 'Kitchen', image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&h=400&fit=crop' },
  { name: 'Yoga Mat Pro', description: 'Non-slip surface, eco-friendly TPE material, 6mm thickness for joint comfort. Includes carrying strap.', price: 34.99, stock: 60, category: 'Sports', image: 'https://images.unsplash.com/photo-1601925228008-9accedeede08?w=400&h=400&fit=crop' },
  { name: 'Leather Minimalist Wallet', description: 'Slim profile genuine leather wallet. RFID blocking, holds up to 8 cards and cash compartment.', price: 29.99, stock: 75, category: 'Accessories', image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400&h=400&fit=crop' },
  { name: 'Smart LED Desk Lamp', description: 'Touch-sensitive dimmer, 5 color temperatures, USB charging port. Eye-care technology reduces blue light.', price: 39.99, stock: 45, category: 'Electronics', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=400&fit=crop' },
  { name: 'Cast Iron Skillet 10 inch', description: 'Pre-seasoned cast iron, oven-safe up to 500F. Even heat distribution, compatible with all cooktops including induction.', price: 44.99, stock: 35, category: 'Kitchen', image: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=400&h=400&fit=crop' },
  { name: 'Running Shoes Lightweight', description: 'Breathable mesh upper, responsive foam midsole. Designed for road running with excellent grip and cushioning.', price: 89.99, stock: 40, category: 'Sports', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop' },
  { name: 'Wooden Bookshelf 5-Tier', description: 'Solid pine wood construction, industrial design. Easy assembly, holds up to 200lbs. Dimensions: 71H x 28W x 12D inches.', price: 129.99, stock: 20, category: 'Furniture', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop' },
  { name: 'Portable Bluetooth Speaker', description: '360 degree sound, IPX7 waterproof, 20-hour playtime. Compact design perfect for outdoor adventures.', price: 59.99, stock: 55, category: 'Electronics', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop' },
  { name: 'Ceramic Pour-Over Coffee Set', description: 'Hand-crafted ceramic dripper with matching carafe. Includes filters. Perfect for specialty coffee brewing.', price: 54.99, stock: 25, category: 'Kitchen', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop' }
];

getDb().then(() => {
  const existing = prepare('SELECT COUNT(*) as count FROM products').get();
  if (existing && existing.count > 0) {
    console.log('Database already has products, skipping seed.');
    process.exit(0);
  }
  for (const p of products) {
    prepare('INSERT INTO products (name, description, price, stock, category, image) VALUES (?, ?, ?, ?, ?, ?)').run(p.name, p.description, p.price, p.stock, p.category, p.image);
  }
  console.log('Seeded', products.length, 'products successfully!');
  process.exit(0);
}).catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
