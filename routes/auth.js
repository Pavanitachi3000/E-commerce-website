const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const dbModule = require('../models/database');

function db() { return dbModule; }

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'All fields are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const existing = db().prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing)
      return res.status(400).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const result = db().prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hash);
    req.session.userId = result.lastInsertRowid;
    req.session.userName = name;
    res.json({ success: true, name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });
    const user = db().prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password' });
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password' });
    req.session.userId = user.id;
    req.session.userName = user.name;
    res.json({ success: true, name: user.name });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

router.get('/me', (req, res) => {
  if (req.session.userId) {
    const user = db().prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.session.userId);
    res.json({ user: user || null });
  } else {
    res.json({ user: null });
  }
});

module.exports = router;
