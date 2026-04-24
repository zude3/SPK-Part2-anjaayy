const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { requireAdmin } = require('../middleware/auth');

// GET /api/alternatif/next-kode - generate kode alternatif berikutnya
router.get('/next-kode', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT kode FROM alternatif ORDER BY kode ASC');
    if (!rows.length) {
      return res.json({ success: true, kode: 'A1' });
    }
    // Ambil semua nomor dari kode yang ada (A1 -> 1, A2 -> 2, dst)
    const numbers = rows
      .map(r => parseInt(r.kode.replace(/\D/g, '')))
      .filter(n => !isNaN(n));
    const maxNum = Math.max(...numbers);
    return res.json({ success: true, kode: `A${maxNum + 1}` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal generate kode.' });
  }
});

// GET /api/alternatif - ambil semua alternatif beserta nilai matriks
router.get('/', async (req, res) => {
  try {
    const [alternatifs] = await pool.query('SELECT * FROM alternatif ORDER BY kode ASC');
    const [kriterias] = await pool.query('SELECT * FROM kriteria ORDER BY kode ASC');
    const [nilais] = await pool.query(`
      SELECT nm.alternatif_id, nm.kriteria_id, nm.nilai, k.kode as kode_kriteria
      FROM nilai_matriks nm
      JOIN kriteria k ON nm.kriteria_id = k.id
    `);

    // Gabungkan nilai ke masing-masing alternatif
    const result = alternatifs.map(alt => {
      const nilaiAlt = {};
      nilais
        .filter(n => n.alternatif_id === alt.id)
        .forEach(n => { nilaiAlt[n.kode_kriteria] = parseFloat(n.nilai); });
      return { ...alt, nilai: nilaiAlt };
    });

    return res.json({ success: true, data: result, kriteria: kriterias });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data alternatif.' });
  }
});

// POST /api/alternatif - tambah alternatif (admin)
router.post('/', requireAdmin, async (req, res) => {
  const { kode, nama, deskripsi, nilai } = req.body;

  if (!kode || !nama) {
    return res.status(400).json({ success: false, message: 'Kode dan nama wajib diisi.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      'INSERT INTO alternatif (kode, nama, deskripsi) VALUES (?, ?, ?)',
      [kode.toUpperCase(), nama, deskripsi || null]
    );
    const altId = result.insertId;

    // Insert nilai matriks jika ada
    if (nilai && typeof nilai === 'object') {
      const [kriterias] = await conn.query('SELECT * FROM kriteria');
      for (const k of kriterias) {
        if (nilai[k.kode] !== undefined) {
          await conn.query(
            'INSERT INTO nilai_matriks (alternatif_id, kriteria_id, nilai) VALUES (?, ?, ?)',
            [altId, k.id, nilai[k.kode]]
          );
        }
      }
    }

    await conn.commit();
    return res.json({ success: true, message: 'Alternatif berhasil ditambahkan.', id: altId });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Kode alternatif sudah ada.' });
    }
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan alternatif.' });
  } finally {
    conn.release();
  }
});

// PUT /api/alternatif/:id - edit alternatif (admin)
router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { kode, nama, deskripsi, nilai } = req.body;

  if (!kode || !nama) {
    return res.status(400).json({ success: false, message: 'Kode dan nama wajib diisi.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      'UPDATE alternatif SET kode=?, nama=?, deskripsi=? WHERE id=?',
      [kode.toUpperCase(), nama, deskripsi || null, id]
    );

    // Update nilai matriks
    if (nilai && typeof nilai === 'object') {
      const [kriterias] = await conn.query('SELECT * FROM kriteria');
      for (const k of kriterias) {
        if (nilai[k.kode] !== undefined) {
          await conn.query(
            `INSERT INTO nilai_matriks (alternatif_id, kriteria_id, nilai) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE nilai = VALUES(nilai)`,
            [id, k.id, nilai[k.kode]]
          );
        }
      }
    }

    await conn.commit();
    return res.json({ success: true, message: 'Alternatif berhasil diperbarui.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui alternatif.' });
  } finally {
    conn.release();
  }
});

// DELETE /api/alternatif/:id - hapus alternatif (admin)
router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM alternatif WHERE id=?', [id]);
    return res.json({ success: true, message: 'Alternatif berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus alternatif.' });
  }
});

module.exports = router;
