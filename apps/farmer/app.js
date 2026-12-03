/* JejakPanen Petani — aplikasi petani SAJA (domain jejakpanen-buyer.pages.dev/petani).
   Alur sesuai Figma JejakPanen: Buat Batch (02) -> Kamera Geotag / Penjemuran / Pengemasan
   (03/08/09, di PWA ini berupa isian tahapan + Geotag GPS) -> Pratinjau & Simpan Luring (04)
   -> Kode QR (06) -> Riwayat Batch (12) + Profil Petani (18).
   Tanpa backend: data batch ikut di tautan verifikasi pembeli di domain terpisah
   (jejakpanen-verifikasi.pages.dev) sebagai ?batch=<base64url JSON>.
   Halaman pembeli TIDAK ada di project ini. */
(function () {
  'use strict';

  var VERIFY_ORIGIN = 'https://jejakpanen-verifikasi.pages.dev';

  var DEFAULT_BATCH = {
      b: 'JP-BM-20261119-004', v: '100% Arabika Gayo', o: 'Bener Meriah, Aceh',
      f: 'Riski', w: '2,5 hektare', g: [4.7161, 96.8067], hp: '2026-11-19', kp: '2026-11-21', r: '2026-11-21',
      k: 95, s: 2, m: 11, d: 3, c: 2, a: 1400, p: 'honey', l: 'medium',
      bs: 'Selesai', bn: 'Semua tahapan selesai, kualitas memenuhi standar — siap jual.',
      sl: 'Bagus — semua tahap selesai, kualitas baik',
      demo: true,
      st: [
        { n: 'Petik', d: '2026-11-19', s: 'Selesai', g: [4.7161, 96.8067], t: 'Buah merah, gotong royong' },
        { n: 'Jemur', d: '2026-11-21', s: 'Selesai', g: [4.7161, 96.8067], t: 'Dijemur 3 hari, 19\u201321 Nov 2026, sampai kering sesuai standar' },
        { n: 'Kemas', d: '2026-11-21', s: 'Selesai', g: [4.7161, 96.8067], t: 'Dikemas + Kode QR unik' }
      ]
  };

  /* ---------- Util ---------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function fmtDate(iso) {
    if (!iso) return '-';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function gpsStr(g) { return g[0] + ' LU / ' + g[1] + ' BT'; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* ---------- Encode batch ke URL verifikasi (domain pembeli) ---------- */
  function encodeBatch(obj) {
    var json = JSON.stringify(obj);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeBatch(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function batchUrl(batch) {
    return VERIFY_ORIGIN + '/?batch=' + encodeBatch(batch);
  }

  /* ---------- Toast + salin ---------- */
  var toast = document.getElementById('toast');
  var timer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 2500);
  }
  function copyText(text, okMsg) {
    function done() { showToast(okMsg || 'Tautan disalin'); }
    function fail() { showToast('Gagal menyalin tautan'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done, fail); });
    } else legacyCopy(text, done, fail);
  }
  function legacyCopy(text, done, fail) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) done(); else fail();
    } catch (e) { fail(); }
  }

  /* ---------- Riwayat Batch (luring, localStorage) ---------- */
  var HISTORY_KEY = 'jejakpanen-riwayat';
  function loadHistory() {
    try {
      var raw = localStorage.getItem(HISTORY_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function renderHistory() {
    var list = document.getElementById('historyList');
    var empty = document.getElementById('historyEmpty');
    var arr = loadHistory();
    empty.hidden = arr.length > 0;
    empty.textContent = arr.length > 0 ? '' : 'Belum ada batch — batch yang kamu simpan akan muncul di sini.';
    list.innerHTML = arr.map(function (entry, i) {
      var b = entry.batch;
      return '<button type="button" class="batch-pick" data-history="' + i + '">' +
        '<span><code>' + esc(b.b) + '</code><small>' + esc(b.bs || '') + ' &middot; Panen ' + esc(fmtDate(b.hp)) + '</small></span>' +
        '<span class="status ' + (b.bs === 'Selesai' ? 'done' : (b.bs === 'Gagal' ? 'fail' : 'doing')) + '">' + esc(b.bs || '') + '</span></button>';
    }).join('');
    renderProfile(arr);
  }
  document.getElementById('historyList').addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('.batch-pick') : null;
    if (!btn) return;
    var entry = loadHistory()[parseInt(btn.getAttribute('data-history'), 10)];
    if (!entry) return;
    currentBatch = entry.batch;
    showQrCard(currentBatch);
    showToast('Kode QR batch ' + currentBatch.b + ' ditampilkan');
  });

  /* ---------- Profil Petani ---------- */
  function renderProfile(arr) {
    var latest = arr.length ? arr[arr.length - 1].batch : null;
    var b = latest || DEFAULT_BATCH;
    document.getElementById('profileAvatar').textContent = (b.f || '?').charAt(0).toUpperCase();
    document.getElementById('profileName').textContent = b.f || 'Riski';
    document.getElementById('profileBio').textContent = 'Petani kopi skala kecil, kebun keluarga ' + (b.w || '') + ' di ' + b.o + '.';
    document.getElementById('profileCount').textContent = arr.length + ' batch tersimpan di perangkat ini.';
    document.getElementById('batchChip').textContent = b.b;
  }

  /* ---------- Form petani: Buat Batch ---------- */
  var currentBatch = DEFAULT_BATCH;
  var pendingBatch = null;
  var form = document.getElementById('batchForm');
  function parseGps(text, fallback) {
    var parts = String(text).split(',');
    var lat = parseFloat(parts[0]), lng = parseFloat(parts[1]);
    if (isNaN(lat) || isNaN(lng)) return fallback;
    return [lat, lng];
  }
  function numOrNull(id) {
    var v = document.getElementById(id).value;
    if (v === '' || v == null) return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function validationErrors() {
    var invalids = Array.prototype.filter.call(form.querySelectorAll('input, select, textarea'), function (el) { return !el.validity.valid; });
    var seen = {};
    var out = [];
    invalids.forEach(function (el) {
      var label = el.closest('label');
      var name = label ? label.textContent.trim().replace(/\s+/g, ' ') : (el.id || 'kolom form');
      name = name.replace(/:?\s*$/, '');
      if (!seen[name]) { seen[name] = true; out.push(name); }
    });
    return out;
  }
  function collectBatch() {
    var stages = Array.prototype.map.call(document.querySelectorAll('.stage-form'), function (el, i) {
      var nameInput = el.querySelector('.s-name');
      var name = nameInput ? nameInput.value.trim() : (el.getAttribute('data-name') || ('Tahapan ' + (i + 1)));
      return {
        n: name || ('Tahapan ' + (i + 1)),
        d: el.querySelector('.s-date').value || null,
        s: el.querySelector('.s-status').value,
        g: parseGps(el.querySelector('.s-gps').value, currentBatch.g),
        t: el.querySelector('.s-note').value.trim()
      };
    });
    return {
      b: document.getElementById('f-batch').value.trim(),
      v: document.getElementById('f-variety').value.trim(),
      o: document.getElementById('f-origin').value.trim(),
      f: document.getElementById('f-farmer').value.trim(),
      w: document.getElementById('f-area').value.trim(),
      g: [parseFloat(document.getElementById('f-lat').value), parseFloat(document.getElementById('f-lng').value)],
      hp: document.getElementById('f-harvest').value,
      kp: document.getElementById('f-pack').value || null,
      r: document.getElementById('f-roast').value || null,
      k: numOrNull('f-caffeine'),
      s: numOrNull('f-sugar'),
      m: numOrNull('f-moisture'),
      d: numOrNull('f-drying'),
      c: numOrNull('f-defect'),
      a: numOrNull('f-altitude'),
      p: document.getElementById('f-process').value,
      l: document.getElementById('f-roastlevel').value,
      bs: document.getElementById('f-status').value,
      bn: document.getElementById('f-statusnote').value.trim(),
      st: stages
    };
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var errBox = document.getElementById('formError');
    if (!form.checkValidity()) {
      var missing = validationErrors();
      errBox.innerHTML = '<strong>Lengkapi dulu sebelum menyimpan:</strong><ul><li>' + missing.map(esc).join('</li><li>') + '</li></ul>';
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Form belum lengkap — cek yang ditandai');
      form.reportValidity();
      return;
    }
    errBox.hidden = true;
    pendingBatch = collectBatch();
    /* Pratinjau & Simpan Luring (Figma 04) */
    document.getElementById('previewBody').innerHTML = [
      ['Kode batch', pendingBatch.b],
      ['Petani', pendingBatch.f],
      ['Asal kebun', pendingBatch.o + ' — ' + gpsStr(pendingBatch.g)],
      ['Varietas', pendingBatch.v],
      ['Panen', fmtDate(pendingBatch.hp)],
      ['Dikemas / roast date', pendingBatch.kp ? fmtDate(pendingBatch.kp) : 'Belum dikemas'],
      ['Status batch', pendingBatch.bs],
      ['Metode olahan', cap(pendingBatch.p) + ' · Roast ' + cap(pendingBatch.l)],
      ['Kadar air / cacat', (pendingBatch.m != null ? pendingBatch.m + '%' : '—') + ' / ' + (pendingBatch.c != null ? pendingBatch.c + '%' : '—')],
      ['Tahapan tercatat', pendingBatch.st.map(function (s) { return s.n + ' (' + s.s + ')'; }).join(', ')]
    ].map(function (row) {
      return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
    }).join('');
    document.getElementById('resultCard').hidden = true;
    document.getElementById('previewCard').hidden = false;
    document.getElementById('previewCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Periksa pratinjau sebelum menyimpan');
  });
  document.getElementById('editBatchBtn').addEventListener('click', function () {
    document.getElementById('previewCard').hidden = true;
    document.getElementById('batchForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('saveOfflineBtn').addEventListener('click', function () {
    if (!pendingBatch) return;
    currentBatch = pendingBatch;
    var arr = loadHistory();
    var idx = -1;
    for (var i = 0; i < arr.length; i++) { if (arr[i].batch.b === currentBatch.b) { idx = i; break; } }
    if (idx >= 0) arr[idx] = { batch: currentBatch, savedAt: new Date().toISOString() };
    else arr.push({ batch: currentBatch, savedAt: new Date().toISOString() });
    saveHistory(arr);
    renderHistory();
    document.getElementById('previewCard').hidden = true;
    showQrCard(currentBatch);
    showToast('Batch tersimpan luring — Kode QR siap');
  });

  /* ---------- Kode QR (Figma 06) ---------- */
  function showQrCard(batch) {
    var url = batchUrl(batch);
    var box = document.getElementById('qrBox');
    box.innerHTML = '';
    try {
      var qr = qrcode(0, 'Q');
      qr.addData(url);
      qr.make();
      box.innerHTML = qr.createSvgTag(5, 8);
    } catch (e) {
      box.innerHTML = '<p class="qr-fallback">QR gagal dibuat. Buka tautan di bawah ini.</p>';
    }
    document.getElementById('batchLink').value = url;
    document.getElementById('viewBuyerLink').setAttribute('href', url);
    document.getElementById('batchChip').textContent = batch.b;
    document.getElementById('resultCard').hidden = false;
    document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.getElementById('copyLinkBtn').addEventListener('click', function () {
    copyText(document.getElementById('batchLink').value, 'Tautan disalin');
  });
  document.getElementById('shareLinkBtn').addEventListener('click', function () {
    var url = document.getElementById('batchLink').value;
    if (!url) return;
    var data = { title: 'JejakPanen — ' + currentBatch.b, text: 'Ketertelusuran kopi JejakPanen — ' + currentBatch.b, url: url };
    if (navigator.share) {
      navigator.share(data).catch(function (err) { if (err && err.name !== 'AbortError') copyText(url); });
    } else copyText(url);
  });
  document.getElementById('backToFormBtn').addEventListener('click', function () {
    document.getElementById('resultCard').hidden = true;
    document.getElementById('batchForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Kembali ke form');
  });

  /* ---------- GPS: Geotag lokasi saya (Figma 03 Kamera Geotag) ---------- */
  var gpsBtn = document.getElementById('gpsBtn');
  var gpsMsg = document.getElementById('gpsMsg');
  gpsBtn.addEventListener('click', function () {
    if (!('geolocation' in navigator)) {
      gpsMsg.textContent = 'GPS tidak tersedia di perangkat ini — isi koordinat manual di atas.';
      gpsMsg.className = 'gps-msg warn';
      showToast('GPS tidak tersedia — isi manual');
      return;
    }
    gpsMsg.textContent = 'Mencari lokasi…';
    gpsMsg.className = 'gps-msg';
    navigator.geolocation.getCurrentPosition(function (pos) {
      document.getElementById('f-lat').value = pos.coords.latitude.toFixed(4);
      document.getElementById('f-lng').value = pos.coords.longitude.toFixed(4);
      gpsMsg.textContent = 'Lokasi ditemukan: ' + pos.coords.latitude.toFixed(4) + ', ' + pos.coords.longitude.toFixed(4) + ' — cek lagi sebelum simpan.';
      gpsMsg.className = 'gps-msg ok';
      showToast('Lokasi GPS terisi');
    }, function () {
      gpsMsg.textContent = 'GPS gagal / izin ditolak — isi koordinat manual di atas (contoh: 4.7161, 96.8067).';
      gpsMsg.className = 'gps-msg warn';
      showToast('GPS tidak didapat — isi manual');
    }, { timeout: 10000, maximumAge: 60000 });
  });

  /* ---------- Tambah / hapus tahapan ---------- */
  var customStageCount = 0;
  document.getElementById('addStageBtn').addEventListener('click', function () {
    customStageCount++;
    var div = document.createElement('div');
    div.className = 'stage-form stage-custom';
    div.innerHTML =
      '<h3>Tahapan tambahan ' + customStageCount + ' <button type="button" class="stage-del">Hapus</button></h3>' +
      '<label>Nama tahapan <input type="text" class="s-name" placeholder="Contoh: Sortasi / Fermentasi" required></label>' +
      '<div class="row2">' +
      '<label>Tanggal <input type="date" class="s-date"></label>' +
      '<label>Status <select class="s-status"><option selected>Selesai</option><option>Berlangsung</option><option>Belum mulai</option><option>Gagal</option><option>Dibatalkan</option></select></label>' +
      '</div>' +
      '<label>GPS (lat, lng) <input type="text" class="s-gps" placeholder="4.7161, 96.8067"></label>' +
      '<label>Catatan <input type="text" class="s-note" placeholder="Catatan tahapan"></label>';
    var fieldset = document.getElementById('stageFieldset');
    fieldset.insertBefore(div, document.getElementById('addStageBtn'));
    div.querySelector('.stage-del').addEventListener('click', function () {
      div.remove();
      showToast('Tahapan dihapus');
    });
    div.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Tahapan ditambahkan — isi nama dan datanya');
  });

  /* ---------- Banner offline ---------- */
  var offlineBanner = document.getElementById('offlineBanner');
  function updateOnlineStatus() {
    var offline = !navigator.onLine;
    offlineBanner.hidden = !offline;
    if (offline) showToast('Kamu sedang offline — halaman dari cache');
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  /* ---------- Init ---------- */
  renderHistory();
})();
