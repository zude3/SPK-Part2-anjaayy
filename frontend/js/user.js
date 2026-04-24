// ============================================
// USER JAVASCRIPT - SPK SAW
// ============================================

let kriteriaData = [];
let hasilData = null;
let chartHasil = null;

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  const nama = sessionStorage.getItem('user_nama') || 'Pengguna';
  document.getElementById('user-greeting').textContent = `Halo, ${nama}`;
  await loadKriteria();
});

async function loadKriteria() {
  try {
    const res = await fetch('/api/kriteria');
    const data = await res.json();
    kriteriaData = data.data || [];
    renderSliders();
    renderInfoKriteria();
  } catch (e) {
    alert('Gagal memuat data kriteria. Pastikan server berjalan.');
  }
}

// ============================================
// SLIDER BOBOT (Auto-normalisasi)
// ============================================
function renderSliders() {
  const container = document.getElementById('slider-kriteria');
  container.innerHTML = kriteriaData.map(k => {
    const defaultVal = Math.round(parseFloat(k.bobot_default) * 100);
    return `
      <div class="slider-container">
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-semibold">${k.kode}</span>
            <span class="text-sm font-medium text-gray-700">${k.nama}</span>
            <span class="text-xs px-2 py-0.5 rounded-full ${k.sifat === 'benefit' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">${k.sifat}</span>
          </div>
          <div class="flex items-center gap-2">
            <!-- Nilai mentah yang diinput user -->
            <input type="number" id="input-${k.kode}" value="${defaultVal}" min="0" max="100"
              class="w-14 text-center border border-gray-300 rounded-lg text-sm py-1 outline-none focus:border-blue-500"
              onchange="syncFromInput('${k.kode}')" />
            <span class="text-gray-400 text-sm">→</span>
            <!-- Bobot aktual setelah dinormalisasi -->
            <span id="norm-${k.kode}" class="w-14 text-center bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-sm py-1 font-semibold">0%</span>
          </div>
        </div>
        <input type="range" id="slider-${k.kode}" min="0" max="100" value="${defaultVal}"
          class="w-full" oninput="syncFromSlider('${k.kode}')" />
      </div>
    `;
  }).join('');
  updateTotalBobot();
}

function syncFromSlider(kode) {
  const val = document.getElementById(`slider-${kode}`).value;
  document.getElementById(`input-${kode}`).value = val;
  updateTotalBobot();
}

function syncFromInput(kode) {
  let val = parseInt(document.getElementById(`input-${kode}`).value) || 0;
  val = Math.max(0, Math.min(100, val));
  document.getElementById(`input-${kode}`).value = val;
  document.getElementById(`slider-${kode}`).value = val;
  updateTotalBobot();
}

// Ambil bobot mentah dari semua slider
function getRawBobot() {
  const raw = {};
  kriteriaData.forEach(k => {
    raw[k.kode] = parseInt(document.getElementById(`input-${k.kode}`)?.value || 0);
  });
  return raw;
}

// Normalisasi bobot agar total = 100%
function getNormalizedBobot() {
  const raw = getRawBobot();
  const total = Object.values(raw).reduce((s, v) => s + v, 0);
  const normalized = {};
  kriteriaData.forEach(k => {
    normalized[k.kode] = total === 0 ? 0 : raw[k.kode] / total;
  });
  return normalized;
}

function updateTotalBobot() {
  const raw = getRawBobot();
  const total = Object.values(raw).reduce((s, v) => s + v, 0);
  const normalized = getNormalizedBobot();

  // Update label bobot aktual tiap kriteria
  kriteriaData.forEach(k => {
    const el = document.getElementById(`norm-${k.kode}`);
    if (el) el.textContent = `${(normalized[k.kode] * 100).toFixed(1)}%`;
  });

  // Update progress bar (selalu penuh karena auto-normalisasi)
  document.getElementById('progress-bobot').style.width = total > 0 ? '100%' : '0%';
  document.getElementById('progress-bobot').className =
    `progress-bar h-full rounded-full ${total > 0 ? 'bg-green-500' : 'bg-gray-300'}`;

  document.getElementById('total-bobot-text').textContent = `${total} poin`;
  document.getElementById('total-bobot-text').className =
    `text-lg font-bold ${total > 0 ? 'text-green-600' : 'text-gray-400'}`;

  const status = document.getElementById('bobot-status');
  const btn = document.getElementById('btn-hitung');

  if (total === 0) {
    status.textContent = 'Geser minimal satu slider untuk mulai.';
    status.className = 'text-xs mt-2 text-gray-400';
    btn.disabled = true;
  } else {
    status.textContent = '✅ Bobot otomatis dinormalisasi menjadi 100%. Siap dihitung!';
    status.className = 'text-xs mt-2 text-green-600 font-medium';
    btn.disabled = false;
  }
}

function resetBobot() {
  kriteriaData.forEach(k => {
    const defaultVal = Math.round(parseFloat(k.bobot_default) * 100);
    document.getElementById(`slider-${k.kode}`).value = defaultVal;
    document.getElementById(`input-${k.kode}`).value = defaultVal;
  });
  updateTotalBobot();
}

function renderInfoKriteria() {
  const container = document.getElementById('info-kriteria');
  container.innerHTML = kriteriaData.map(k => `
    <div class="bg-gray-50 rounded-xl p-3 flex items-start gap-3">
      <div class="bg-blue-100 p-1.5 rounded-lg mt-0.5">
        <i class="fas ${k.sifat === 'benefit' ? 'fa-arrow-trend-up text-green-600' : 'fa-arrow-trend-down text-red-500'} text-sm"></i>
      </div>
      <div>
        <p class="font-medium text-gray-700 text-sm">${k.kode} - ${k.nama}</p>
        <p class="text-xs text-gray-500 mt-0.5">
          ${k.sifat === 'benefit' ? 'Semakin tinggi nilainya, semakin baik' : 'Semakin rendah nilainya, semakin baik'}
        </p>
      </div>
    </div>
  `).join('');
}

// ============================================
// HITUNG SPK
// ============================================
async function hitungSPK() {
  // Gunakan bobot yang sudah dinormalisasi
  const bobot = getNormalizedBobot();
  const nama = sessionStorage.getItem('user_nama') || 'Anonim';

  document.getElementById('loading').classList.remove('hidden');

  try {
    const res = await fetch('/api/spk/hitung', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bobot, nama_pengguna: nama })
    });
    const data = await res.json();

    if (!data.success) {
      alert(data.message);
      return;
    }

    hasilData = data.data;
    // Simpan bobot aktual untuk ditampilkan di detail & PDF
    hasilData.bobotAktual = bobot;
    renderHasil(hasilData);
    showStep('hasil');
  } catch (e) {
    alert('Gagal menghitung. Pastikan server berjalan.');
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

// ============================================
// RENDER HASIL
// ============================================
function renderHasil(data) {
  const { preferensi, kriteria } = data;
  const terbaik = preferensi[0];

  // Rekomendasi utama
  document.getElementById('rekomendasi-utama').innerHTML = `
    <div class="flex items-center gap-4">
      <div class="bg-white bg-opacity-20 p-3 rounded-xl">
        <i class="fas fa-trophy text-yellow-300 text-2xl"></i>
      </div>
      <div>
        <p class="text-green-100 text-sm">Rekomendasi Terbaik</p>
        <h3 class="text-2xl font-bold">${terbaik.nama}</h3>
        <p class="text-green-100 text-sm mt-1">Nilai Preferensi: <strong>${terbaik.preferensi.toFixed(4)}</strong> &bull; ${terbaik.label}</p>
      </div>
    </div>
  `;

  // Daftar ranking
  const labelClass = {
    'Sangat Direkomendasikan': 'badge-sangat',
    'Direkomendasikan': 'badge-direk',
    'Pertimbangkan': 'badge-pertimbang',
    'Opsi Terakhir': 'badge-opsi'
  };

  document.getElementById('daftar-ranking').innerHTML = preferensi.map(p => `
    <div class="result-card rank-${p.ranking} rounded-xl p-4 flex items-center gap-4">
      <div class="text-2xl font-bold ${p.ranking === 1 ? 'text-green-600' : 'text-gray-400'} w-8 text-center">#${p.ranking}</div>
      <div class="flex-1">
        <div class="flex items-center gap-2 flex-wrap">
          <h4 class="font-semibold text-gray-800">${p.nama}</h4>
          <span class="${labelClass[p.label] || 'badge-opsi'} text-xs px-2 py-0.5 rounded-full font-medium">${p.label}</span>
        </div>
        <div class="mt-2">
          <div class="flex items-center gap-2">
            <div class="flex-1 bg-gray-200 rounded-full h-2">
              <div class="h-2 rounded-full ${p.ranking === 1 ? 'bg-green-500' : 'bg-blue-400'}" style="width:${(p.preferensi * 100).toFixed(1)}%"></div>
            </div>
            <span class="text-sm font-mono font-semibold text-gray-700">${p.preferensi.toFixed(4)}</span>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  // Chart
  if (chartHasil) chartHasil.destroy();
  const ctx = document.getElementById('chart-hasil').getContext('2d');
  chartHasil = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: preferensi.map(p => p.nama),
      datasets: [{
        label: 'Nilai Preferensi',
        data: preferensi.map(p => p.preferensi),
        backgroundColor: preferensi.map((p, i) => i === 0 ? '#22c55e' : '#3b82f6'),
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => `Nilai: ${ctx.raw.toFixed(4)}`
          }
        }
      },
      scales: {
        y: { beginAtZero: true, max: 1, ticks: { callback: v => v.toFixed(2) } }
      }
    }
  });

  // Render detail
  renderDetail(data);
}

// ============================================
// RENDER DETAIL PERHITUNGAN
// ============================================
function renderDetail(data) {
  const { kriteria, normalisasi, preferensi } = data;

  // Bobot aktual (sudah dinormalisasi)
  const bobotContainer = document.getElementById('detail-bobot');
  const bobotAktual = data.bobotAktual || {};
  bobotContainer.innerHTML = Object.entries(bobotAktual).map(([k, v]) => `
    <span class="bg-blue-50 text-blue-700 text-xs px-3 py-1 rounded-full border border-blue-200">${k}: <strong>${(v * 100).toFixed(1)}%</strong></span>
  `).join('');

  const thStyle = 'border border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-600';
  const tdStyle = 'border border-gray-200 px-3 py-2 text-center text-gray-700';

  // Matriks Keputusan
  const matriksData = normalisasi;
  document.getElementById('tabel-matriks').innerHTML = `
    <thead><tr>
      <th class="${thStyle}">Alternatif</th>
      ${kriteria.map(k => `<th class="${thStyle}">${k.kode}<br><span class="font-normal text-xs text-gray-400">${k.nama}</span></th>`).join('')}
    </tr></thead>
    <tbody>
      ${matriksData.map(a => `
        <tr>
          <td class="${tdStyle} text-left font-medium">${a.nama}</td>
          ${kriteria.map(k => `<td class="${tdStyle}">${a.nilai[k.kode] ?? '-'}</td>`).join('')}
        </tr>
      `).join('')}
    </tbody>
  `;

  // Matriks Normalisasi
  document.getElementById('tabel-normalisasi').innerHTML = `
    <thead><tr>
      <th class="${thStyle}">Alternatif</th>
      ${kriteria.map(k => `<th class="${thStyle}">${k.kode}<br><span class="font-normal text-xs text-gray-400">${k.sifat}</span></th>`).join('')}
    </tr></thead>
    <tbody>
      ${matriksData.map(a => `
        <tr>
          <td class="${tdStyle} text-left font-medium">${a.nama}</td>
          ${kriteria.map(k => `<td class="${tdStyle}">${(a.normNilai[k.kode] ?? 0).toFixed(4)}</td>`).join('')}
        </tr>
      `).join('')}
    </tbody>
  `;

  // Nilai Preferensi
  document.getElementById('tabel-preferensi').innerHTML = `
    <thead><tr>
      <th class="${thStyle}">Ranking</th>
      <th class="${thStyle}">Alternatif</th>
      <th class="${thStyle}">Nilai Preferensi (V)</th>
      <th class="${thStyle}">Keterangan</th>
    </tr></thead>
    <tbody>
      ${preferensi.map(p => `
        <tr class="${p.ranking === 1 ? 'bg-green-50' : ''}">
          <td class="${tdStyle} font-bold">#${p.ranking}</td>
          <td class="${tdStyle} text-left font-medium">${p.nama}</td>
          <td class="${tdStyle} font-mono font-semibold">${p.preferensi.toFixed(4)}</td>
          <td class="${tdStyle}">${p.label}</td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

// ============================================
// STEP NAVIGATION
// ============================================
function showStep(step) {
  document.getElementById('step-bobot').classList.add('hidden');
  document.getElementById('step-hasil').classList.add('hidden');
  document.getElementById('step-detail').classList.add('hidden');

  document.getElementById(`step-${step}`).classList.remove('hidden');

  // Update step indicator
  const steps = ['bobot', 'hasil', 'detail'];
  const circles = [null, 'step-2-circle', 'step-3-circle'];
  const texts = [null, 'step-2-text', 'step-3-text'];

  steps.forEach((s, i) => {
    if (i === 0) return;
    const circle = document.getElementById(circles[i]);
    const text = document.getElementById(texts[i]);
    const idx = steps.indexOf(step);
    if (i < idx + 1) {
      circle.className = 'step-done w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold';
      text.className = 'text-sm font-medium text-green-600 hidden sm:block';
    } else if (i === idx) {
      circle.className = 'step-active w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold';
      text.className = 'text-sm font-medium text-blue-700 hidden sm:block';
    } else {
      circle.className = 'step-inactive w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold';
      text.className = 'text-sm font-medium text-gray-400 hidden sm:block';
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================
// EXPORT PDF
// ============================================
function exportPDF() {
  if (!hasilData) return;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const { preferensi, kriteria, normalisasi } = hasilData;
  const nama = sessionStorage.getItem('user_nama') || 'Anonim';
  const now = new Date().toLocaleString('id-ID');

  // Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 35, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('SPK Bengkel Motor - Metode SAW', 14, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistem Penunjang Keputusan - Kelompok 7', 14, 23);
  doc.text(`Pengguna: ${nama} | ${now}`, 14, 30);

  doc.setTextColor(0, 0, 0);
  let y = 45;

  // Bobot
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Bobot Kriteria yang Digunakan', 14, y);
  y += 7;
  const bobotAktual = hasilData.bobotAktual || {};
  const bobotRows = kriteria.map(k => {
    const raw = parseInt(document.getElementById(`input-${k.kode}`)?.value || 0);
    const aktual = (bobotAktual[k.kode] || 0) * 100;
    return [k.kode, k.nama, k.sifat, `${raw} poin`, `${aktual.toFixed(1)}%`];
  });
  doc.autoTable({
    startY: y,
    head: [['Kode', 'Nama Kriteria', 'Sifat', 'Poin Input', 'Bobot Aktual']],
    body: bobotRows,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235] },
    margin: { left: 14 }
  });
  y = doc.lastAutoTable.finalY + 10;

  // Hasil Ranking
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Hasil Perankingan', 14, y);
  y += 7;
  doc.autoTable({
    startY: y,
    head: [['Ranking', 'Nama Bengkel', 'Nilai Preferensi', 'Keterangan']],
    body: preferensi.map(p => [`#${p.ranking}`, p.nama, p.preferensi.toFixed(4), p.label]),
    theme: 'striped',
    headStyles: { fillColor: [34, 197, 94] },
    margin: { left: 14 },
    didParseCell: (data) => {
      if (data.row.index === 0 && data.section === 'body') {
        data.cell.styles.fillColor = [240, 253, 244];
        data.cell.styles.fontStyle = 'bold';
      }
    }
  });
  y = doc.lastAutoTable.finalY + 10;

  // Normalisasi
  if (y > 220) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Matriks Normalisasi', 14, y);
  y += 7;
  const normHead = ['Alternatif', ...kriteria.map(k => k.kode)];
  const normBody = normalisasi.map(a => [a.nama, ...kriteria.map(k => (a.normNilai[k.kode] ?? 0).toFixed(4))]);
  doc.autoTable({
    startY: y,
    head: [normHead],
    body: normBody,
    theme: 'striped',
    headStyles: { fillColor: [139, 92, 246] },
    margin: { left: 14 }
  });

  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Halaman ${i} dari ${pageCount} | SPK Bengkel Motor - Kelompok 7`, 14, 290);
  }

  doc.save(`SPK_Bengkel_${nama}_${Date.now()}.pdf`);
}
