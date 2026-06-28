const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../store.db.json');

let db = null;

async function getDb() {
  if (db) return db;
  const SQL = await initSqlJs();
  
  // Load existing DB if present
  if (fs.existsSync(DB_PATH)) {
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    const buf = Buffer.from(data, 'base64');
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'customer',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      category TEXT,
      image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      shipping_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL
    );
  `);

  save();
  return db;
}

function save() {
  if (!db) return;
  const data = Buffer.from(db.export()).toString('base64');
  fs.writeFileSync(DB_PATH, JSON.stringify(data));
}

// Sync wrappers that match better-sqlite3 API style
function prepare(sql) {
  return {
    get: (...params) => {
      const result = db.exec(sql, params);
      if (!result.length || !result[0].values.length) return undefined;
      const cols = result[0].columns;
      const row = result[0].values[0];
      const obj = {};
      cols.forEach((c, i) => { obj[c] = row[i]; });
      return obj;
    },
    all: (...params) => {
      const result = db.exec(sql, params);
      if (!result.length) return [];
      const cols = result[0].columns;
      return result[0].values.map(row => {
        const obj = {};
        cols.forEach((c, i) => { obj[c] = row[i]; });
        return obj;
      });
    },
    run: (...params) => {
      db.run(sql, params);
      save();
      const lastId = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
      return { lastInsertRowid: lastId };
    }
  };
}

function exec(sql) {
  db.run(sql);
  save();
}

function transaction(fn) {
  return () => {
    try {
      db.run('BEGIN');
      const result = fn();
      db.run('COMMIT');
      save();
      return result;
    } catch (e) {
      db.run('ROLLBACK');
      throw e;
    }
  };
}

module.exports = { getDb, prepare: (sql) => prepare(sql), exec, transaction, save };
