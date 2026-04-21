const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { ticketQueue } = require('../middleware/queue');
router.get('/:concertId/availability', (req, res) => {
  const db = req.app.locals.db;
  const { concertId } = req.params;
  db.get(`SELECT id, name, artist, date, available_tickets, total_tickets, price_per_ticket FROM concerts WHERE id = ?`, [concertId], (err, concert) => {
    if (err) return res.status(500).json({ success: false, message: 'Error cek ketersediaan tiket', error: err.message });
    if (!concert) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    const queueStats = ticketQueue.getQueueStats(concertId);
    res.json({ success: true, concert: { id: concert.id, name: concert.name, artist: concert.artist, date: concert.date, totalTickets: concert.total_tickets, availableTickets: concert.available_tickets, soldTickets: concert.total_tickets - concert.available_tickets, pricePerTicket: concert.price_per_ticket, availability: concert.available_tickets > 0 ? 'Tersedia' : 'Sold Out' }, queue: queueStats });
  });
});
router.post('/:concertId/join-queue', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const { concertId } = req.params;
  const { quantity } = req.body;
  const userId = req.userId;
  if (!quantity || quantity < 1) return res.status(400).json({ success: false, message: 'Jumlah tiket minimal 1' });
  db.get('SELECT id, available_tickets FROM concerts WHERE id = ?', [concertId], (err, concert) => {
    if (err) return res.status(500).json({ success: false, message: 'Error saat join queue', error: err.message });
    if (!concert) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    if (concert.available_tickets === 0) return res.status(400).json({ success: false, message: 'Tiket sudah sold out' });
    const queueEntry = ticketQueue.addToQueue(concertId, userId, quantity);
    res.status(200).json({ success: true, message: 'Berhasil masuk antrian', queue: { position: queueEntry.position, quantity: queueEntry.quantity, timestamp: new Date(queueEntry.timestamp).toISOString(), estimatedWait: `${(queueEntry.position * 2)}ms` } });
  });
});
router.get('/:concertId/queue-position', verifyToken, (req, res) => {
  const { concertId } = req.params;
  const userId = req.userId;
  const position = ticketQueue.getQueuePosition(concertId, userId);
  const stats = ticketQueue.getQueueStats(concertId);
  if (position === null) return res.status(404).json({ success: false, message: 'User tidak ada dalam antrian' });
  res.json({ success: true, queue: { position, totalInQueue: stats.totalInQueue, estimatedWait: `${(position * 2)}ms` } });
});
module.exports = router;
