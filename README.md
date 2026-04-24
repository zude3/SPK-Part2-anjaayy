# SPK Bengkel Motor - Metode SAW
**Sistem Penunjang Keputusan** untuk rekomendasi bengkel motor terbaik menggunakan metode **Simple Additive Weighting (SAW)**.

---

## Fitur

### 👤 Pengguna (Tanpa Login)
- Atur bobot kepentingan kriteria via slider interaktif (total harus 100%)
- Hitung rekomendasi bengkel secara real-time
- Lihat hasil ranking dengan label: Sangat Direkomendasikan, Direkomendasikan, Pertimbangkan, Opsi Terakhir
- Visualisasi grafik nilai preferensi (Chart.js)
- Lihat detail perhitungan: matriks keputusan, normalisasi, nilai preferensi
- Export hasil ke PDF (jsPDF)

### 🛡️ Admin (Login Required)
- Dashboard statistik + grafik distribusi bobot & alternatif terpilih
- CRUD Kriteria (kode, nama, sifat cost/benefit, bobot default)
- CRUD Alternatif bengkel beserta nilai matriks keputusan
- Lihat & hapus riwayat perhitungan pengguna

---

## Tech Stack
- **Backend**: Node.js + Express
- **Database**: MySQL
- **Frontend**: HTML + Tailwind CSS + Chart.js + jsPDF
- **Auth**: Express Session

---

## Instalasi

### 1. Setup Database
```sql
-- Jalankan file SQL di MySQL
source backend/db/database.sql
```

### 2. Konfigurasi Environment
Edit file `backend/.env`:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=spk_bengkel
SESSION_SECRET=your_secret_key
PORT=3000
```

### 3. Install Dependencies
```bash
cd backend
npm install
```

### 4. Generate Password Admin
```bash
cd backend
node db/seed.js
```

### 5. Jalankan Server
```bash
npm start
# atau untuk development:
npm run dev
```

### 5. Akses Aplikasi
Buka browser: **http://localhost:3000**

---

## Akun Default
| Role  | Username | Password |
|-------|----------|----------|
| Admin | admin    | admin123 |

---

## Struktur Project
```
project/
├── backend/
│   ├── server.js
│   ├── .env
│   ├── package.json
│   ├── db/
│   │   ├── connection.js
│   │   └── database.sql
│   ├── middleware/
│   │   └── auth.js
│   └── routes/
│       ├── auth.js
│       ├── kriteria.js
│       ├── alternatif.js
│       └── spk.js
└── frontend/
    ├── index.html        (halaman login/pilih peran)
    ├── admin/
    │   └── index.html    (dashboard admin)
    ├── user/
    │   └── index.html    (halaman kalkulasi user)
    └── js/
        ├── admin.js
        └── user.js
```

---

## Kriteria & Alternatif (Data Awal)

### Kriteria
| Kode | Nama | Sifat | Bobot Default |
|------|------|-------|---------------|
| C1 | Harga Servis | Cost | 20% |
| C2 | Kualitas Pelayanan | Benefit | 30% |
| C3 | Kelengkapan Peralatan | Benefit | 25% |
| C4 | Jarak Lokasi | Cost | 10% |
| C5 | Waktu Pengerjaan | Cost | 15% |

### Alternatif
| Kode | Nama |
|------|------|
| A1 | San Motor PDG |
| A2 | Mahkota Jaya Motor |
| A3 | Champion Motor |
| A4 | Hengspeed |
| A5 | Bengkel HaiMotor |
