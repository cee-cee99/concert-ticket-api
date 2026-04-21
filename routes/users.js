const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
router.get('/profile', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.userId;
  db.get(`SELECT id, username, email, full_name, phone, address, created_at, updated_at FROM users WHERE id = ?`, [userId], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil profile', error: err.message });
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    res.json({ success: true, data: user });
  });
});
router.put('/profile/update', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.userId;
  const { full_name, phone, address, email } = req.body;
  const updateData = {};
  if (full_name) updateData.full_name = full_name;
  if (phone) updateData.phone = phone;
  if (address) updateData.address = address;
  if (email) updateData.email = email;
  if (Object.keys(updateData).length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
  const fields = Object.keys(updateData);
  const query = `UPDATE users SET ${fields.map(f => `${f} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  const values = [...fields.map(f => updateData[f]), userId];
  db.run(query, values, function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) return res.status(400).json({ success: false, message: 'Email sudah digunakan' });
      return res.status(500).json({ success: false, message: 'Error update profile', error: err.message });
    }
    res.json({ success: true, message: 'Profile berhasil diupdate' });
  });
});
router.get('/checkout-data', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.userId;
  db.get(`SELECT email, full_name, phone, address FROM users WHERE id = ?`, [userId], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil checkout data', error: err.message });
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    res.json({ success: true, message: 'Data siap digunakan untuk quick checkout', checkoutData: { email: user.email, fullName: user.full_name, phone: user.phone, address: user.address } });
  });
});
router.delete('/account/delete', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.userId;
  const { password } = req.body;
  if (!password) return res.status(400).json({ success: false, message: 'Password wajib diisi untuk menghapus akun' });
  const bcrypt = require('bcryptjs');
  db.get('SELECT password FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: 'Error verifikasi password', error: err.message });
    const passwordMatch = bcrypt.compareSync(password, user.password);
    if (!passwordMatch) return res.status(401).json({ success: false, message: 'Password salah' });
    db.run('DELETE FROM users WHERE id = ?', [userId], function(err) {
      if (err) return res.status(500).json({ success: false, message: 'Error menghapus akun', error: err.message });
      res.json({ success: true, message: 'Akun berhasil dihapus' });
    });
  });
});
module.exports = router;
