const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const concertRoutes = require('./routes/concerts');
const ticketRoutes = require('./routes/tickets');
const bookingRoutes = require('./routes/bookings');
const userRoutes = require('./routes/users');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Error opening database:', err);
  else {
    console.log('✅ Database connected:', dbPath);
    initializeDatabase();
  }
});

app.locals.db = db;

function initializeDatabase() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT UNIQUE NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,full_name TEXT,phone TEXT,address TEXT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS concerts (id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,artist TEXT NOT NULL,date TEXT NOT NULL,location TEXT NOT NULL,description TEXT,total_tickets INTEGER NOT NULL,available_tickets INTEGER NOT NULL,price_per_ticket REAL NOT NULL,status TEXT DEFAULT 'upcoming',created_at DATETIME DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,concert_id INTEGER NOT NULL,quantity INTEGER NOT NULL,total_price REAL NOT NULL,status TEXT DEFAULT 'confirmed',booking_code TEXT UNIQUE NOT NULL,booked_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY (user_id) REFERENCES users(id),FOREIGN KEY (concert_id) REFERENCES concerts(id))`);
    db.run(`CREATE TABLE IF NOT EXISTS queue_entries (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,concert_id INTEGER NOT NULL,queue_position INTEGER NOT NULL,status TEXT DEFAULT 'pending',entered_at DATETIME DEFAULT CURRENT_TIMESTAMP,processed_at DATETIME,FOREIGN KEY (user_id) REFERENCES users(id),FOREIGN KEY (concert_id) REFERENCES concerts(id))`);
    console.log('✅ Database schema initialized');
  });
}

app.use('/api/auth', authRoutes);
app.use('/api/concerts', concertRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API is running' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error', error: process.env.NODE_ENV === 'development' ? err.message : undefined });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found' });
});

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
