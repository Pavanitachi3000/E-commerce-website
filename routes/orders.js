const express = require('express');
const router = express.Router();
const dbModule = require('../models/database');
const { requireAuth } = require('../middleware/auth');
function db() { return dbModule; }

router.post('/', requireAuth, (req, res) => {
  const { items, shipping_address } = req.body;
  if (!items || !items.length)
    return res.status(400).json({ error: 'Cart is empty' });
  if (!shipping_address)
    return res.status(400).json({ error: 'Shipping address is required' });

  const placeOrder = db().transaction(() => {
    let total = 0;
    const enriched = [];
    for (const item of items) {
      const product = db().prepare('SELECT * FROM products WHERE id = ?').get(item.id);
      if (!product) throw new Error('Product ' + item.id + ' not found');
      if (product.stock < item.quantity) throw new Error('Insufficient stock for ' + product.name);
      enriched.push({ product, quantity: item.quantity });
      total += product.price * item.quantity;
    }
    const order = db().prepare('INSERT INTO orders (user_id, total, status, shipping_address) VALUES (?, ?, ?, ?)').run(req.session.userId, total, 'confirmed', shipping_address);
    for (const { product, quantity } of enriched) {
      db().prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)').run(order.lastInsertRowid, product.id, quantity, product.price);
      db().prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(quantity, product.id);
    }
    return order.lastInsertRowid;
  });

  try {
    const orderId = placeOrder();
    res.json({ success: true, orderId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/my', requireAuth, (req, res) => {
  const orders = db().prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.session.userId);
  for (const order of orders) {
    order.items = db().prepare('SELECT oi.*, p.name, p.image FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?').all(order.id);
  }
  res.json(orders);
});

router.get('/:id', requireAuth, (req, res) => {
  const order = db().prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.session.userId);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.items = db().prepare('SELECT oi.*, p.name, p.image FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?').all(order.id);
  res.json(order);
});

module.exports = router;
