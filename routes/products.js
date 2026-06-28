const express = require('express');
const router = express.Router();
const dbModule = require('../models/database');
function db() { return dbModule; }

router.get('/categories', (req, res) => {
  const categories = db().prepare('SELECT DISTINCT category FROM products WHERE category IS NOT NULL').all();
  res.json(categories.map(c => c.category));
});

router.get('/', (req, res) => {
  const { category, search, page = 1, limit = 12 } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (search) { query += ' AND (name LIKE ? OR description LIKE ?)'; params.push('%' + search + '%', '%' + search + '%'); }
  
  const countQ = query.replace('SELECT *', 'SELECT COUNT(*) as total');
  const countResult = db().prepare(countQ).get(...params);
  const total = countResult ? countResult.total : 0;

  query += ' LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));
  const products = db().prepare(query).all(...params);
  res.json({ products, total, page: Number(page), pages: Math.ceil(total / limit) });
});

router.get('/:id', (req, res) => {
  const product = db().prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

module.exports = router;
