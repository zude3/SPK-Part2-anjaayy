const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'spk_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // set true jika pakai HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 jam
  }
}));

// Serve static files (frontend)
app.use(express.static(path.join(__dirname, '../frontend')));

// ============================================
// ROUTES API
// ============================================
app.use('/api/auth', require('./routes/auth'));
app.use('/api/kriteria', require('./routes/kriteria'));
app.use('/api/alternatif', require('./routes/alternatif'));
app.use('/api/spk', require('./routes/spk'));

// ============================================
// SERVE FRONTEND PAGES
// ============================================
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/admin*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/admin/index.html'));
});

app.get('/user*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/user/index.html'));
});

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
  console.log(`✅ Server berjalan di http://localhost:${PORT}`);
  console.log(`📊 SPK Bengkel Motor - SAW Method`);
});
