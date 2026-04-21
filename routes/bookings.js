const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { ticketQueue } = require('../middleware/queue');
function generateBookingCode() {
  const date = new Date();
  const timestamp = date.getTime();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BKG-${timestamp}-${random}`;
}
router.post('/checkout', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const { concertId, quantity } = req.body;
  const userId = req.userId;
  if (!concertId || !quantity) return res.status(400).json({ success: false, message: 'Concert ID dan quantity wajib diisi' });
  db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil data user', error: err.message });
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    db.get('SELECT * FROM concerts WHERE id = ?', [concertId], (err, concert) => {
      if (err) return res.status(500).json({ success: false, message: 'Error mengambil data konser', error: err.message });
      if (!concert) return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
      const queuePosition = ticketQueue.getQueuePosition(concertId, userId);
      if (queuePosition === null) return res.status(400).json({ success: false, message: 'Anda belum join antrian. Gunakan /api/tickets/{concertId}/join-queue terlebih dahulu' });
      const nextInQueue = ticketQueue.getNextInQueue(concertId);
      if (!nextInQueue || nextInQueue.userId !== userId) return res.status(400).json({ success: false, message: `Belum giliran Anda. Posisi dalam antrian: ${queuePosition}`, queue: { yourPosition: queuePosition, totalInQueue: ticketQueue.getQueueStats(concertId).totalInQueue } });
      if (concert.available_tickets < quantity) return res.status(400).json({ success: false, message: `Tiket tidak cukup. Tersedia: ${concert.available_tickets}, Diminta: ${quantity}` });
      const totalPrice = concert.price_per_ticket * quantity;
      const bookingCode = generateBookingCode();
      db.run(`INSERT INTO bookings (user_id, concert_id, quantity, total_price, booking_code) VALUES (?, ?, ?, ?, ?)`, [userId, concertId, quantity, totalPrice, bookingCode], function(err) {
        if (err) return res.status(500).json({ success: false, message: 'Error membuat booking', error: err.message });
        db.run(`UPDATE concerts SET available_tickets = available_tickets - ? WHERE id = ?`, [quantity, concertId], (err) => {
          if (err) return res.status(500).json({ success: false, message: 'Error update tiket', error: err.message });
          ticketQueue.processBooking(concertId, userId);
          res.status(201).json({ success: true, message: 'Booking berhasil! 🎉', booking: { bookingCode, userId, concertId, concertName: concert.name, artist: concert.artist, date: concert.date, location: concert.location, quantity, pricePerTicket: concert.price_per_ticket, totalPrice, bookedAt: new Date().toISOString(), userData: { username: user.username, email: user.email, fullName: user.full_name, phone: user.phone, address: user.address } } });
        });
      });
    });
  });
});
router.get('/user/my-bookings', verifyToken, (req, res) => {
  const db = req.app.locals.db;
  const userId = req.userId;
  db.all(`SELECT b.*, c.name as concert_name, c.artist, c.date, c.location FROM bookings b JOIN concerts c ON b.concert_id = c.id WHERE b.user_id = ? ORDER BY b.booked_at DESC`, [userId], (err, bookings) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil booking', error: err.message });
    res.json({ success: true, data: bookings, total: bookings.length });
  });
});
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  db.all(`SELECT b.*, c.name as concert_name, u.username, u.email FROM bookings b JOIN concerts c ON b.concert_id = c.id JOIN users u ON b.user_id = u.id ORDER BY b.booked_at DESC`, (err, bookings) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil data booking', error: err.message });
    res.json({ success: true, data: bookings, total: bookings.length });
  });
});
router.get('/:bookingCode', (req, res) => {
  const db = req.app.locals.db;
  const { bookingCode } = req.params;
  db.get(`SELECT b.*, c.name as concert_name, c.artist, c.date, c.location, u.username, u.email FROM bookings b JOIN concerts c ON b.concert_id = c.id JOIN users u ON b.user_id = u.id WHERE b.booking_code = ?`, [bookingCode], (err, booking) => {
    if (err) return res.status(500).json({ success: false, message: 'Error mengambil booking', error: err.message });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    res.json({ success: true, data: booking });
  });
});
module.exports = router;
