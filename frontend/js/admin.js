// ============================================
// ADMIN JAVASCRIPT
// ============================================

let kriteriaData = [];
let alternatifData = [];
let chartBobot = null;
let chartTerbaik = null;

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  await checkAuth();
  await loadDashboard();
});

async function checkAuth() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    const data = await res.json();
    if (!data.success || data.user?.role !== 'admin') {
      window.location.href = '/';
    } else {
      document.getElementById('admin-name').textContent = data.user.nama || data.user.username;
    }
  } catch (e) {
    window.location.href = '/';
  }
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/';
}

// ============================================
// NAVIGASI
// ============================================
function showPage(page) {
  ['dashboard', 'kriteria', 'alternatif', 'riwayat'].forEach(p => {
    document.getElementById(`page-${p}`).classList.add('hidden');
    document.getElementById(`nav-${p}`)?.classList.remove('active');
  });
  document.getElementById(`page-${page}`).classList.remove('hidden');
  document.getElementById(`nav-${page}`)?.classList.add('active');

  const titles = { dashboard: 'Dashboard', kriteria: 'Manajemen Kriteria', alternatif: 'Manajemen Alternatif', riwayat: 'Riwayat Perhitungan' };
  document.getElementById('page-title').textContent = titles[page];

  if (page === 'dashboard') loadDashboard();
  if (page === 'kriteria') loadKriteria();
  if (page === 'alternatif') loadAlternatif();
  if (page === 'riwayat') loadRiwayat();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ============================================
// DASHBOARD
// ============================================
async function loadDashboard() {
  try {
    const [resK, resA, resR] = await Promise.all([
      fetch('/api/kriteria', { credentials: 'include' }),
      fetch('/api/alternatif', { credentials: 'include' }),
      fetch('/api/spk/riwayat', { credentials: 'include' })
    ]);
    const [dataK, dataA, dataR] = await Promise.all([resK.json(), resA.json(), resR.json()]);

    document.getElementById('stat-kriteria').textContent = dataK.data?.length || 0;
    document.getElementById('stat-alternatif').textContent = dataA.data?.length || 0;
    document.getElementById('stat-riwayat').textContent = dataR.data?.length || 0;

    // Chart bobot kriteria
    if (dataK.data?.length) {
      renderChartBobot(dataK.data);
    }

    // Chart alternatif terbaik
    if (dataR.data?.length) {
      renderChartTerbaik(dataR.data);
    }
  } catch (e) {
    console.error(e);
  }
}

function renderChartBobot(kriterias) {
  const ctx = document.getElementById('chart-bobot').getContext('2d');
  if (chartBobot) chartBobot.destroy();
  chartBobot = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: kriterias.map(k => `${k.kode} - ${k.nama}`),
      datasets: [{
        data: kriterias.map(k => (parseFloat(k.bobot_default) * 100).toFixed(1)),
        backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316'],
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11 } } }
      }
    }
  });
}

function renderChartTerbaik(riwayat) {
  const ctx = document.getElementById('chart-terbaik').getContext('2d');
  const count = {};
  riwayat.forEach(r => {
    count[r.alternatif_terbaik] = (count[r.alternatif_terbaik] || 0) + 1;
  });
  if (chartTerbaik) chartTerbaik.destroy();
  chartTerbaik = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(count),
      datasets: [{
        label: 'Frekuensi Terpilih',
        data: Object.values(count),
        backgroundColor: '#3b82f6',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}

// ============================================
// KRITERIA
// ============================================
async function loadKriteria() {
  try {
    const res = await fetch('/api/kriteria', { credentials: 'include' });
    const data = await res.json();
    kriteriaData = data.data || [];
    renderTabelKriteria(kriteriaData);
  } catch (e) {
    showToast('Gagal memuat data kriteria', 'error');
  }
}

function renderTabelKriteria(data) {
  const tbody = document.getElementById('tabel-kriteria');
  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400">Belum ada data kriteria</td></tr>';
    return;
  }
  tbody.innerHTML = data.map(k => `
    <tr class="table-row border-b border-gray-50">
      <td class="px-5 py-3 font-mono font-semibold text-blue-600">${k.kode}</td>
      <td class="px-5 py-3 font-medium text-gray-700">${k.nama}</td>
      <td class="px-5 py-3">
        <span class="badge-${k.sifat} text-xs px-2 py-1 rounded-full font-medium capitalize">${k.sifat}</span>
      </td>
      <td class="px-5 py-3 text-gray-600">${(parseFloat(k.bobot_default) * 100).toFixed(1)}%</td>
      <td class="px-5 py-3 text-center">
        <button onclick="editKriteria(${k.id})" class="text-blue-500 hover:text-blue-700 mr-3"><i class="fas fa-edit"></i></button>
        <button onclick="deleteKriteria(${k.id}, '${k.nama}')" class="text-red-400 hover:text-red-600"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

function openModalKriteria(id = null) {
  document.getElementById('kriteria-id').value = '';
  document.getElementById('kriteria-kode').value = '';
  document.getElementById('kriteria-nama').value = '';
  document.getElementById('kriteria-sifat').value = 'benefit';
  document.getElementById('kriteria-bobot').value = '';
  document.getElementById('modal-kriteria-title').textContent = 'Tambah Kriteria';
  document.getElementById('modal-kriteria').classList.remove('hidden');
}

function editKriteria(id) {
  const k = kriteriaData.find(x => x.id === id);
  if (!k) return;
  document.getElementById('kriteria-id').value = k.id;
  document.getElementById('kriteria-kode').value = k.kode;
  document.getElementById('kriteria-nama').value = k.nama;
  document.getElementById('kriteria-sifat').value = k.sifat;
  document.getElementById('kriteria-bobot').value = (parseFloat(k.bobot_default) * 100).toFixed(0);
  document.getElementById('modal-kriteria-title').textContent = 'Edit Kriteria';
  document.getElementById('modal-kriteria').classList.remove('hidden');
}

async function submitKriteria(e) {
  e.preventDefault();
  const id = document.getElementById('kriteria-id').value;
  const payload = {
    kode: document.getElementById('kriteria-kode').value,
    nama: document.getElementById('kriteria-nama').value,
    sifat: document.getElementById('kriteria-sifat').value,
    bobot_default: parseFloat(document.getElementById('kriteria-bobot').value) / 100
  };

  try {
    const url = id ? `/api/kriteria/${id}` : '/api/kriteria';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method, credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      closeModal('modal-kriteria');
      loadKriteria();
    } else {
      showToast(data.message, 'error');
    }
  } catch (e) {
    showToast('Terjadi kesalahan', 'error');
  }
}

async function deleteKriteria(id, nama) {
  if (!confirm(`Hapus kriteria "${nama}"? Ini akan menghapus semua nilai terkait.`)) return;
  try {
    const res = await fetch(`/api/kriteria/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      loadKriteria();
    } else {
      showToast(data.message, 'error');
    }
  } catch (e) {
    showToast('Terjadi kesalahan', 'error');
  }
}

// ============================================
// ALTERNATIF
// ============================================
async function loadAlternatif() {
  try {
    const res = await fetch('/api/alternatif', { credentials: 'include' });
    const data = await res.json();
    alternatifData = data.data || [];
    kriteriaData = data.kriteria || kriteriaData;
    renderTabelAlternatif(alternatifData, kriteriaData);
  } catch (e) {
    showToast('Gagal memuat data alternatif', 'error');
  }
}

function renderTabelAlternatif(alts, kriterias) {
  const tbody = document.getElementById('tabel-alternatif');
  if (!alts.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400">Belum ada data alternatif</td></tr>';
    return;
  }
  tbody.innerHTML = alts.map(a => `
    <tr class="table-row border-b border-gray-50">
      <td class="px-5 py-3 font-mono font-semibold text-green-600">${a.kode}</td>
      <td class="px-5 py-3 font-medium text-gray-700">${a.nama}</td>
      <td class="px-5 py-3 text-gray-500 text-xs">${a.deskripsi || '-'}</td>
      <td class="px-5 py-3">
        <div class="flex gap-2 flex-wrap">
          ${kriterias.map(k => `
            <span class="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
              ${k.kode}: <strong>${a.nilai[k.kode] ?? '-'}</strong>
            </span>
          `).join('')}
        </div>
      </td>
      <td class="px-5 py-3 text-center">
        <button onclick="editAlternatif(${a.id})" class="text-blue-500 hover:text-blue-700 mr-3"><i class="fas fa-edit"></i></button>
        <button onclick="deleteAlternatif(${a.id}, '${a.nama}')" class="text-red-400 hover:text-red-600"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

async function openModalAlternatif() {
  if (!kriteriaData.length) {
    const res = await fetch('/api/kriteria', { credentials: 'include' });
    const data = await res.json();
    kriteriaData = data.data || [];
  }

  document.getElementById('alt-id').value = '';
  document.getElementById('alt-nama').value = '';
  document.getElementById('alt-deskripsi').value = '';
  document.getElementById('modal-alt-title').textContent = 'Tambah Alternatif';
  renderFormNilai({});

  // Auto-generate kode dari data yang sudah ada di memori
  const nextKode = generateNextKode(alternatifData);
  document.getElementById('alt-kode').value = nextKode;

  document.getElementById('modal-alternatif').classList.remove('hidden');
}

// Generate kode alternatif berikutnya dari array data lokal
function generateNextKode(data) {
  if (!data || !data.length) return 'A1';
  const numbers = data
    .map(a => parseInt(a.kode.replace(/\D/g, '')))
    .filter(n => !isNaN(n));
  if (!numbers.length) return 'A1';
  return `A${Math.max(...numbers) + 1}`;
}

function editAlternatif(id) {
  const a = alternatifData.find(x => x.id === id);
  if (!a) return;
  document.getElementById('alt-id').value = a.id;
  document.getElementById('alt-kode').value = a.kode;
  document.getElementById('alt-nama').value = a.nama;
  document.getElementById('alt-deskripsi').value = a.deskripsi || '';
  document.getElementById('modal-alt-title').textContent = 'Edit Alternatif';
  renderFormNilai(a.nilai || {});
  document.getElementById('modal-alternatif').classList.remove('hidden');
}

function renderFormNilai(nilaiExisting) {
  const container = document.getElementById('form-nilai-kriteria');
  container.innerHTML = kriteriaData.map(k => `
    <div class="flex items-center gap-3">
      <div class="flex-1">
        <label class="text-xs text-gray-500">${k.kode} - ${k.nama} <span class="badge-${k.sifat} text-xs px-1 rounded">${k.sifat}</span></label>
        <input type="number" id="nilai-${k.kode}" value="${nilaiExisting[k.kode] || ''}"
          min="1" max="5" placeholder="1-5"
          class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-blue-500 mt-1" required />
      </div>
    </div>
  `).join('');
}

async function submitAlternatif(e) {
  e.preventDefault();
  const id = document.getElementById('alt-id').value;
  const nilai = {};
  kriteriaData.forEach(k => {
    nilai[k.kode] = parseFloat(document.getElementById(`nilai-${k.kode}`).value);
  });

  const payload = {
    kode: document.getElementById('alt-kode').value,
    nama: document.getElementById('alt-nama').value,
    deskripsi: document.getElementById('alt-deskripsi').value,
    nilai
  };

  try {
    const url = id ? `/api/alternatif/${id}` : '/api/alternatif';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method, credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      closeModal('modal-alternatif');
      loadAlternatif();
    } else {
      showToast(data.message, 'error');
    }
  } catch (e) {
    showToast('Terjadi kesalahan', 'error');
  }
}

async function deleteAlternatif(id, nama) {
  if (!confirm(`Hapus alternatif "${nama}"?`)) return;
  try {
    const res = await fetch(`/api/alternatif/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      loadAlternatif();
    } else {
      showToast(data.message, 'error');
    }
  } catch (e) {
    showToast('Terjadi kesalahan', 'error');
  }
}

// ============================================
// RIWAYAT
// ============================================
async function loadRiwayat() {
  try {
    const res = await fetch('/api/spk/riwayat', { credentials: 'include' });
    const data = await res.json();
    renderTabelRiwayat(data.data || []);
  } catch (e) {
    showToast('Gagal memuat riwayat', 'error');
  }
}

function renderTabelRiwayat(data) {
  const tbody = document.getElementById('tabel-riwayat');
  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400">Belum ada riwayat perhitungan</td></tr>';
    return;
  }
  tbody.innerHTML = data.map((r, i) => `
    <tr class="table-row border-b border-gray-50">
      <td class="px-5 py-3 text-gray-500">${i + 1}</td>
      <td class="px-5 py-3 font-medium text-gray-700">${r.nama_pengguna}</td>
      <td class="px-5 py-3">
        <span class="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
          <i class="fas fa-trophy mr-1"></i>${r.alternatif_terbaik}
        </span>
      </td>
      <td class="px-5 py-3 text-gray-500 text-xs">${new Date(r.created_at).toLocaleString('id-ID')}</td>
      <td class="px-5 py-3 text-center">
        <button onclick="lihatDetailRiwayat(${r.id})" class="text-blue-500 hover:text-blue-700 mr-3 text-xs"><i class="fas fa-eye mr-1"></i>Detail</button>
        <button onclick="hapusRiwayat(${r.id})" class="text-red-400 hover:text-red-600 text-xs"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

async function lihatDetailRiwayat(id) {
  try {
    const res = await fetch(`/api/spk/riwayat/${id}`, { credentials: 'include' });
    const data = await res.json();
    if (!data.success) return;
    const r = data.data;
    const bobot = JSON.parse(r.bobot_input);
    const preferensi = JSON.parse(r.hasil_preferensi);

    document.getElementById('detail-riwayat-content').innerHTML = `
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div><span class="text-gray-500">Pengguna:</span> <strong>${r.nama_pengguna}</strong></div>
          <div><span class="text-gray-500">Waktu:</span> <strong>${new Date(r.created_at).toLocaleString('id-ID')}</strong></div>
          <div><span class="text-gray-500">Terbaik:</span> <strong class="text-green-600">${r.alternatif_terbaik}</strong></div>
        </div>
        <div>
          <h4 class="font-semibold text-gray-700 mb-2">Bobot yang Digunakan</h4>
          <div class="flex flex-wrap gap-2">
            ${Object.entries(bobot).map(([k, v]) => `
              <span class="bg-blue-50 text-blue-700 text-xs px-3 py-1 rounded-full">${k}: ${(v*100).toFixed(1)}%</span>
            `).join('')}
          </div>
        </div>
        <div>
          <h4 class="font-semibold text-gray-700 mb-2">Hasil Perankingan</h4>
          <table class="w-full text-sm border-collapse">
            <thead><tr class="bg-gray-50">
              <th class="px-3 py-2 text-left border border-gray-200">Ranking</th>
              <th class="px-3 py-2 text-left border border-gray-200">Alternatif</th>
              <th class="px-3 py-2 text-left border border-gray-200">Nilai Preferensi</th>
              <th class="px-3 py-2 text-left border border-gray-200">Keterangan</th>
            </tr></thead>
            <tbody>
              ${preferensi.map(p => `
                <tr class="${p.ranking === 1 ? 'bg-green-50' : ''}">
                  <td class="px-3 py-2 border border-gray-200 font-bold">#${p.ranking}</td>
                  <td class="px-3 py-2 border border-gray-200">${p.nama}</td>
                  <td class="px-3 py-2 border border-gray-200 font-mono">${p.preferensi.toFixed(4)}</td>
                  <td class="px-3 py-2 border border-gray-200">${p.label}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('modal-riwayat').classList.remove('hidden');
  } catch (e) {
    showToast('Gagal memuat detail', 'error');
  }
}

async function hapusRiwayat(id) {
  if (!confirm('Hapus riwayat ini?')) return;
  try {
    const res = await fetch(`/api/spk/riwayat/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      loadRiwayat();
    }
  } catch (e) {
    showToast('Terjadi kesalahan', 'error');
  }
}

// ============================================
// UTILITIES
// ============================================
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = document.getElementById('toast-icon');
  document.getElementById('toast-msg').textContent = msg;
  icon.className = type === 'success' ? 'fas fa-check-circle text-green-400' : 'fas fa-exclamation-circle text-red-400';
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Tutup modal saat klik overlay
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) this.classList.add('hidden');
  });
});
