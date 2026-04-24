const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { requireAdmin } = require('../middleware/auth');

// GET /api/kriteria - ambil semua kriteria
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM kriteria ORDER BY kode ASC');
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data kriteria.' });
  }
});

// POST /api/kriteria - tambah kriteria (admin)
router.post('/', requireAdmin, async (req, res) => {
  const { kode, nama, sifat, bobot_default } = req.body;

  if (!kode || !nama || !sifat || bobot_default === undefined) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi.' });
  }

  if (!['cost', 'benefit'].includes(sifat)) {
    return res.status(400).json({ success: false, message: 'Sifat harus cost atau benefit.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO kriteria (kode, nama, sifat, bobot_default) VALUES (?, ?, ?, ?)',
      [kode.toUpperCase(), nama, sifat, bobot_default]
    );
    return res.json({ success: true, message: 'Kriteria berhasil ditambahkan.', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Kode kriteria sudah ada.' });
    }
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan kriteria.' });
  }
});

// PUT /api/kriteria/:id - edit kriteria (admin)
router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { kode, nama, sifat, bobot_default } = req.body;

  if (!kode || !nama || !sifat || bobot_default === undefined) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi.' });
  }

  try {
    await pool.query(
      'UPDATE kriteria SET kode=?, nama=?, sifat=?, bobot_default=? WHERE id=?',
      [kode.toUpperCase(), nama, sifat, bobot_default, id]
    );
    return res.json({ success: true, message: 'Kriteria berhasil diperbarui.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kriteria.' });
  }
});

// DELETE /api/kriteria/:id - hapus kriteria (admin)
router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM kriteria WHERE id=?', [id]);
    return res.json({ success: true, message: 'Kriteria berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kriteria.' });
  }
});

module.exports = router;
