const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const router = express.Router();
router.post('/register', (req, res) => {
  const { username, email, password, full_name } = req.body;
  const db = req.app.locals.db;
  if (!username || !email || !password) return res.status(400).json({ success: false, message: 'Username, email, dan password wajib diisi' });
  const hashedPassword = bcrypt.hashSync(password, 10);
  db.run(`INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)`, [username, email, hashedPassword, full_name], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) return res.status(400).json({ success: false, message: 'Username atau email sudah terdaftar' });
      return res.status(500).json({ success: false, message: 'Error saat registrasi', error: err.message });
    }
    res.status(201).json({ success: true, message: 'Registrasi berhasil', userId: this.lastID });
  });
});
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const db = req.app.locals.db;
  if (!username || !password) return res.status(400).json({ success: false, message: 'Username dan password wajib diisi' });
  db.get(`SELECT id, username, email, password FROM users WHERE username = ?`, [username], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: 'Error saat login', error: err.message });
    if (!user) return res.status(401).json({ success: false, message: 'Username atau password salah' });
    const passwordMatch = bcrypt.compareSync(password, user.password);
    if (!passwordMatch) return res.status(401).json({ success: false, message: 'Username atau password salah' });
    const token = jwt.sign({ userId: user.id, username: user.username }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '7d' });
    res.json({ success: true, message: 'Login berhasil', token, user: { id: user.id, username: user.username, email: user.email } });
  });
});
router.post('/verify', (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
    if (err) return res.status(401).json({ success: false, message: 'Token tidak valid', error: err.message });
    res.json({ success: true, message: 'Token valid', user: decoded });
  });
});
module.exports = router;
