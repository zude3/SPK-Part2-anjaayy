-- ============================================
-- DATABASE SPK BENGKEL MOTOR - SAW METHOD
-- ============================================

CREATE DATABASE IF NOT EXISTS spk_bengkel;
USE spk_bengkel;

-- Tabel Users (hanya admin yang perlu login)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'admin',
  nama VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Kriteria
CREATE TABLE IF NOT EXISTS kriteria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(10) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  sifat ENUM('cost', 'benefit') NOT NULL,
  bobot_default DECIMAL(5,4) NOT NULL DEFAULT 0.2000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Alternatif
CREATE TABLE IF NOT EXISTS alternatif (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(10) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  deskripsi TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Nilai Matriks Keputusan
CREATE TABLE IF NOT EXISTS nilai_matriks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alternatif_id INT NOT NULL,
  kriteria_id INT NOT NULL,
  nilai DECIMAL(10,4) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (alternatif_id) REFERENCES alternatif(id) ON DELETE CASCADE,
  FOREIGN KEY (kriteria_id) REFERENCES kriteria(id) ON DELETE CASCADE,
  UNIQUE KEY unique_nilai (alternatif_id, kriteria_id)
);

-- Tabel Riwayat Perhitungan
CREATE TABLE IF NOT EXISTS riwayat (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_pengguna VARCHAR(100) DEFAULT 'Anonim',
  bobot_input JSON NOT NULL,
  hasil_normalisasi JSON NOT NULL,
  hasil_preferensi JSON NOT NULL,
  alternatif_terbaik VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- DATA AWAL
-- ============================================

-- Admin default
-- PENTING: Setelah import SQL ini, jalankan: node db/seed.js
-- untuk generate hash password yang benar (password: admin123)
INSERT INTO users (username, password, role, nama) VALUES
('admin', 'PLACEHOLDER_RUN_SEED', 'admin', 'Administrator');

-- Kriteria
INSERT INTO kriteria (kode, nama, sifat, bobot_default) VALUES
('C1', 'Harga Servis', 'cost', 0.2000),
('C2', 'Kualitas Pelayanan', 'benefit', 0.3000),
('C3', 'Kelengkapan Peralatan', 'benefit', 0.2500),
('C4', 'Jarak Lokasi', 'cost', 0.1000),
('C5', 'Waktu Pengerjaan', 'cost', 0.1500);

-- Alternatif
INSERT INTO alternatif (kode, nama, deskripsi) VALUES
('A1', 'San Motor PDG', 'Bengkel motor terpercaya di Padang'),
('A2', 'Mahkota Jaya Motor', 'Bengkel dengan pelayanan lengkap'),
('A3', 'Champion Motor', 'Bengkel spesialis motor sport'),
('A4', 'Hengspeed', 'Bengkel cepat dan terjangkau'),
('A5', 'Bengkel HaiMotor', 'Bengkel motor umum');

-- Nilai Matriks (sesuai dokumen)
-- A1: C1=2, C2=5, C3=4, C4=5, C5=4
INSERT INTO nilai_matriks (alternatif_id, kriteria_id, nilai) VALUES
(1, 1, 2), (1, 2, 5), (1, 3, 4), (1, 4, 5), (1, 5, 4),
-- A2: C1=4, C2=4, C3=3, C4=4, C5=3
(2, 1, 4), (2, 2, 4), (2, 3, 3), (2, 4, 4), (2, 5, 3),
-- A3: C1=2, C2=5, C3=5, C4=5, C5=5
(3, 1, 2), (3, 2, 5), (3, 3, 5), (3, 4, 5), (3, 5, 5),
-- A4: C1=3, C2=4, C3=4, C4=2, C5=2
(4, 1, 3), (4, 2, 4), (4, 3, 4), (4, 4, 2), (4, 5, 2),
-- A5: C1=5, C2=3, C3=3, C4=4, C5=3
(5, 1, 5), (5, 2, 3), (5, 3, 3), (5, 4, 4), (5, 5, 3);
