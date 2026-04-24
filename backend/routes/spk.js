const express = require('express');
const router = express.Router();
const pool = require('../db/connection');

// Fungsi kalkulasi SAW
function hitungSAW(alternatifs, kriterias, bobotInput) {
  // 1. Normalisasi matriks
  const normalized = alternatifs.map(alt => {
    const normNilai = {};
    kriterias.forEach(k => {
      const nilaiAlt = parseFloat(alt.nilai[k.kode]) || 0;
      const semuaNilai = alternatifs.map(a => parseFloat(a.nilai[k.kode]) || 0);
      const maxNilai = Math.max(...semuaNilai);
      const minNilai = Math.min(...semuaNilai);

      if (k.sifat === 'benefit') {
        normNilai[k.kode] = maxNilai === 0 ? 0 : parseFloat((nilaiAlt / maxNilai).toFixed(4));
      } else {
        // cost
        normNilai[k.kode] = nilaiAlt === 0 ? 0 : parseFloat((minNilai / nilaiAlt).toFixed(4));
      }
    });
    return { ...alt, normNilai };
  });

  // 2. Hitung nilai preferensi (V)
  const preferensi = normalized.map(alt => {
    let v = 0;
    kriterias.forEach(k => {
      const bobot = parseFloat(bobotInput[k.kode]) || 0;
      v += bobot * (alt.normNilai[k.kode] || 0);
    });
    return {
      id: alt.id,
      kode: alt.kode,
      nama: alt.nama,
      normNilai: alt.normNilai,
      nilai: alt.nilai,
      preferensi: parseFloat(v.toFixed(4))
    };
  });

  // 3. Urutkan berdasarkan nilai preferensi tertinggi
  preferensi.sort((a, b) => b.preferensi - a.preferensi);

  // 4. Tambahkan ranking dan label
  preferensi.forEach((item, index) => {
    item.ranking = index + 1;
    item.label = getLabel(item.preferensi, index);
  });

  return { normalized, preferensi };
}

function getLabel(nilai, ranking) {
  if (ranking === 0) return 'Sangat Direkomendasikan';
  if (ranking === 1) return 'Direkomendasikan';
  if (ranking === 2) return 'Direkomendasikan';
  if (ranking === 3) return 'Pertimbangkan';
  return 'Opsi Terakhir';
}

// POST /api/spk/hitung - hitung SAW
router.post('/hitung', async (req, res) => {
  const { bobot, nama_pengguna } = req.body;

  if (!bobot || typeof bobot !== 'object') {
    return res.status(400).json({ success: false, message: 'Data bobot tidak valid.' });
  }

  try {
    // Ambil data kriteria dan alternatif
    const [kriterias] = await pool.query('SELECT * FROM kriteria ORDER BY kode ASC');
    const [alternatifs] = await pool.query('SELECT * FROM alternatif ORDER BY kode ASC');
    const [nilais] = await pool.query(`
      SELECT nm.alternatif_id, nm.kriteria_id, nm.nilai, k.kode as kode_kriteria
      FROM nilai_matriks nm
      JOIN kriteria k ON nm.kriteria_id = k.id
    `);

    // Validasi total bobot = 1
    const totalBobot = Object.values(bobot).reduce((sum, b) => sum + parseFloat(b), 0);
    if (Math.abs(totalBobot - 1) > 0.001) {
      return res.status(400).json({
        success: false,
        message: `Total bobot harus 100%. Saat ini: ${(totalBobot * 100).toFixed(1)}%`
      });
    }

    // Gabungkan nilai ke alternatif
    const altWithNilai = alternatifs.map(alt => {
      const nilaiAlt = {};
      nilais
        .filter(n => n.alternatif_id === alt.id)
        .forEach(n => { nilaiAlt[n.kode_kriteria] = parseFloat(n.nilai); });
      return { ...alt, nilai: nilaiAlt };
    });

    // Hitung SAW
    const { normalized, preferensi } = hitungSAW(altWithNilai, kriterias, bobot);

    // Simpan ke riwayat
    await pool.query(
      `INSERT INTO riwayat (nama_pengguna, bobot_input, hasil_normalisasi, hasil_preferensi, alternatif_terbaik)
       VALUES (?, ?, ?, ?, ?)`,
      [
        nama_pengguna || 'Anonim',
        JSON.stringify(bobot),
        JSON.stringify(normalized.map(n => ({ kode: n.kode, nama: n.nama, normNilai: n.normNilai }))),
        JSON.stringify(preferensi),
        preferensi[0]?.nama || '-'
      ]
    );

    return res.json({
      success: true,
      data: {
        kriteria: kriterias,
        normalisasi: normalized.map(n => ({ kode: n.kode, nama: n.nama, normNilai: n.normNilai, nilai: n.nilai })),
        preferensi,
        alternatif_terbaik: preferensi[0]
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menghitung SPK.' });
  }
});

// GET /api/spk/riwayat - ambil riwayat perhitungan
router.get('/riwayat', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nama_pengguna, bobot_input, alternatif_terbaik, created_at FROM riwayat ORDER BY created_at DESC LIMIT 50'
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil riwayat.' });
  }
});

// GET /api/spk/riwayat/:id - detail riwayat
router.get('/riwayat/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM riwayat WHERE id=?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Riwayat tidak ditemukan.' });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail riwayat.' });
  }
});

// DELETE /api/spk/riwayat/:id - hapus riwayat (admin)
router.delete('/riwayat/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM riwayat WHERE id=?', [req.params.id]);
    return res.json({ success: true, message: 'Riwayat berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus riwayat.' });
  }
});

module.exports = router;
