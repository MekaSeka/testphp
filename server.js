// server.js
const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

// Базовая авторизация для админки
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';

function basicAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type === 'Basic' && token) {
    const [u, p] = Buffer.from(token, 'base64').toString().split(':');
    if (u === ADMIN_USER && p === ADMIN_PASS) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Admin"');
  return res.status(401).send('Authentication required');
}

// Подготовка БД
const DB_FILE = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(DB_FILE);

db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT
    )`
  );

  // Сидируем пример, если таблица пустая
  db.get('SELECT COUNT(*) AS cnt FROM items', (err, row) => {
    if (err) return console.error(err);
    if (row.cnt === 0) {
      const stmt = db.prepare(
        'INSERT INTO items (name, phone, email, address) VALUES (?, ?, ?, ?)'
      );
      stmt.run('Иван Петров', '+7 999 111-22-33', 'ivan@example.com', 'Москва');
      stmt.run('ООО "Пример"', '+31 6 1234 5678', 'contact@primer.nl', 'Амстердам');
      stmt.finalize();
      console.log('Seed data inserted');
    }
  });
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Статика для фронта (index, style, script, admin assets)
app.use(express.static(__dirname));

// Поисковый API (публичный)
app.get('/api/search', (req, res) => {
  const q = (req.query.query || '').trim();
  if (q.length < 2) return res.json([]);

  const like = `%${q}%`;
  const sql = `
    SELECT id, name, phone, email, address
    FROM items
    WHERE name LIKE ? OR phone LIKE ? OR email LIKE ? OR address LIKE ?
    ORDER BY id DESC
    LIMIT 100
  `;
  db.all(sql, [like, like, like, like], (err, rows) => {
    if (err) return res.status(500).json({ error: 'db_error' });
    res.json(rows);
  });
});

// Админ: получить все записи (защищено)
app.get('/api/items', basicAuth, (req, res) => {
  db.all(
    'SELECT id, name, phone, email, address FROM items ORDER BY id DESC',
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'db_error' });
      res.json(rows);
    }
  );
});

// Админ: добавить запись (защищено)
app.post('/api/items', basicAuth, (req, res) => {
  const { name, phone = '', email = '', address = '' } = req.body || {};
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ error: 'name_required' });
  }

  const sql =
    'INSERT INTO items (name, phone, email, address) VALUES (?, ?, ?, ?)';
  db.run(sql, [name.trim(), phone.trim(), email.trim(), address.trim()], function (err) {
    if (err) return res.status(500).json({ error: 'db_error' });
    const id = this.lastID;
    db.get(
      'SELECT id, name, phone, email, address FROM items WHERE id = ?',
      [id],
      (e, row) => {
        if (e) return res.status(500).json({ error: 'db_error' });
        res.status(201).json(row);
      }
    );
  });
});

// Админ: удалить запись (защищено)
app.delete('/api/items/:id', basicAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'invalid_id' });
  }
  db.run('DELETE FROM items WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ error: 'db_error' });
    if (this.changes === 0) return res.status(404).json({ error: 'not_found' });
    res.json({ ok: true, id });
  });
});

// Защищённая страница админа
app.get('/admin', basicAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
