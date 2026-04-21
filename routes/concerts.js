const express = require('express');
const router = express.Router();
const { verifyToken, verifyAdmin } = require('../middleware/auth');
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const { status } = req.query;
  let query = 'SELECT * FROM concerts';
  const params = [];
  if (status) { query += ' WHERE status = ?'; params.push(status); }
  query += ' ORDER BY date ASC';
  db.all(query, params, (err, concerts) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil data konser', error: err.message });
    res.json({ success: true, data: concerts, total: concerts.length });
  });
});
router.get('/:id', (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  db.get('SELECT * FROM concerts WHERE id = ?', [id], (err, concert) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil data konser', error: err.message });
    if (!concert) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    res.json({ success: true, data: concert });
  });
});
router.post('/', verifyAdmin, (req, res) => {
  const db = req.app.locals.db;
  const { name, artist, date, location, description, total_tickets, price_per_ticket } = req.body;
  if (!name || !artist || !date || !location || !total_tickets || !price_per_ticket) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi' });
  }
  db.run(`INSERT INTO concerts (name, artist, date, location, description, total_tickets, available_tickets, price_per_ticket) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [name, artist, date, location, description, total_tickets, total_tickets, price_per_ticket], function(err) {
    if (err) return res.status(500).json({ success: false, message: 'Error membuat konser', error: err.message });
    res.status(201).json({ success: true, message: 'Konser berhasil dibuat', concertId: this.lastID });
  });
});
router.put('/:id', verifyAdmin, (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const updateFields = req.body;
  const allowedFields = ['name', 'artist', 'date', 'location', 'description', 'total_tickets', 'available_tickets', 'price_per_ticket', 'status'];
  const fields = Object.keys(updateFields).filter(key => allowedFields.includes(key));
  if (fields.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada field yang valid untuk diupdate' });
  const query = `UPDATE concerts SET ${fields.map(f => `${f} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  const values = [...fields.map(f => updateFields[f]), id];
  db.run(query, values, function(err) {
    if (err) return res.status(500).json({ success: false, message: 'Error update konser', error: err.message });
    if (this.changes === 0) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    res.json({ success: true, message: 'Konser berhasil diupdate' });
  });
});
router.delete('/:id', verifyAdmin, (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  db.run('DELETE FROM concerts WHERE id = ?', [id], function(err) {
    if (err) return res.status(500).json({ success: false, message: 'Error menghapus konser', error: err.message });
    if (this.changes === 0) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    res.json({ success: true, message: 'Konser berhasil dihapus' });
  });
});
module.exports = router;
