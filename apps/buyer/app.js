/* JejakPanen Verifikasi — halaman pembeli STANDALONE (domain jejakpanen-verifikasi.pages.dev).
   Satu halaman verifikasi saja: tanpa login, tanpa navigasi, tanpa tautan ke halaman lain,
   tanpa embed. Replika Layar E (Website Pembeli) Figma JejakPanen: info kopi, asal/kebun,
   parameter kualitas, tahapan, petani, cek keaslian.
   Data batch dibaca dari URL: ?demo=<kode batch> (batch demo bawaan) atau
   ?batch=<base64url JSON> (batch buatan petani, tautan dari domain petani). */
(function () {
  'use strict';

  /* ---------- Data demo (5 batch contoh: bagus, gagal, pending, kualitas rendah, baru dimulai) ---------- */
  var DEMOS = [
    {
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
    },
    {
      b: 'JP-BM-20261115-002', v: '100% Arabika Gayo', o: 'Bener Meriah, Aceh',
      f: 'Riski', w: '2,5 hektare', g: [4.7152, 96.8051], hp: '2026-11-15', kp: null, r: null,
      k: null, s: null, m: 18, d: 6, c: 12, a: 1400, p: 'honey', l: null,
      bs: 'Gagal', bn: 'Jemur gagal — hujan berkepanjangan di Bener Meriah 15–20 Nov 2026, biji tidak kering (kadar air 18% melebihi batas 12%). Batch ditolak, tidak dilanjutkan ke kemas. Perlu olah ulang.',
      sl: 'Gagal — jemur kena hujan, kadar air 18%',
      demo: true,
      st: [
        { n: 'Petik', d: '2026-11-15', s: 'Selesai', g: [4.7152, 96.8051], t: 'Buah merah, gotong royong' },
        { n: 'Jemur', d: '2026-11-20', s: 'Gagal', g: [4.7152, 96.8051], t: 'Hujan berkepanjangan 15–20 Nov, biji tidak kering, kadar air 18%' },
        { n: 'Kemas', d: null, s: 'Dibatalkan', g: [4.7152, 96.8051], t: 'Dibatalkan — batch ditolak, tidak layak kemas' }
      ]
    },
    {
      b: 'JP-BM-20261122-006', v: '100% Arabika Gayo', o: 'Bener Meriah, Aceh',
      f: 'Riski', w: '2,5 hektare', g: [4.7178, 96.8089], hp: '2026-11-22', kp: null, r: null,
      k: null, s: null, m: 15, d: 2, c: 3, a: 1400, p: 'honey', l: null,
      bs: 'Menunggu', bn: 'Batch sedang berjalan — petik selesai 22 Nov, jemur sedang berlangsung sejak 23 Nov. Bisa dilanjutkan kapan saja.',
      sl: 'Pending — jemur sedang berlangsung',
      demo: true,
      st: [
        { n: 'Petik', d: '2026-11-22', s: 'Selesai', g: [4.7178, 96.8089], t: 'Buah merah, gotong royong' },
        { n: 'Jemur', d: '2026-11-23', s: 'Berlangsung', g: [4.7178, 96.8089], t: 'Dijemur sejak 23 Nov, perkiraan selesai 26 Nov, tergantung cuaca' },
        { n: 'Kemas', d: null, s: 'Belum mulai', g: [4.7178, 96.8089], t: 'Menunggu jemur selesai' }
      ]
    },
    {
      b: 'JP-BM-20261110-001', v: '100% Arabika Gayo', o: 'Bener Meriah, Aceh',
      f: 'Riski', w: '2,5 hektare', g: [4.7148, 96.8075], hp: '2026-11-10', kp: '2026-11-16', r: '2026-11-16',
      k: 80, s: 3, m: 14, d: 5, c: 8, a: 1400, p: 'washed', l: 'medium',
      bs: 'Kualitas rendah', bn: 'Selesai, tapi di bawah standar — kadar air 14% dan cacat 8% karena cuaca mendung saat jemur (5 hari). Dijual dengan harga lebih rendah.',
      sl: 'Kualitas rendah — kadar air 14%, cacat 8%',
      demo: true,
      st: [
        { n: 'Petik', d: '2026-11-10', s: 'Selesai', g: [4.7148, 96.8075], t: 'Buah merah, gotong royong' },
        { n: 'Jemur', d: '2026-11-15', s: 'Selesai', g: [4.7148, 96.8075], t: 'Dijemur 5 hari, 10–15 Nov 2026, cuaca mendung — kering tidak merata' },
        { n: 'Kemas', d: '2026-11-16', s: 'Selesai', g: [4.7148, 96.8075], t: 'Dikemas + Kode QR unik' }
      ]
    },
    {
      b: 'JP-BM-20261124-007', v: '100% Arabika Gayo', o: 'Bener Meriah, Aceh',
      f: 'Riski', w: '2,5 hektare', g: [4.7169, 96.8044], hp: '2026-11-24', kp: null, r: null,
      k: null, s: null, m: null, d: 0, c: null, a: 1400, p: 'natural', l: null,
      bs: 'Menunggu', bn: 'Batch baru dimulai — petik sedang berlangsung 24 Nov. Jemur dan kemas belum dimulai.',
      sl: 'Baru dimulai — petik sedang berlangsung',
      demo: true,
      st: [
        { n: 'Petik', d: '2026-11-24', s: 'Berlangsung', g: [4.7169, 96.8044], t: 'Petik dimulai 24 Nov, buah merah, gotong royong' },
        { n: 'Jemur', d: null, s: 'Belum mulai', g: [4.7169, 96.8044], t: 'Menunggu petik selesai' },
        { n: 'Kemas', d: null, s: 'Belum mulai', g: [4.7169, 96.8044], t: 'Menunggu jemur selesai' }
      ]
    }
  ];
  var DEMO = DEMOS[0];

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
  function fmtNum(n) { return Number(n).toLocaleString('id-ID'); }
  function kafeinLabel(mg) { return mg < 80 ? 'Rendah' : (mg <= 120 ? 'Sedang' : 'Tinggi'); }
  function gulaLabel(g) { return g < 5 ? 'Rendah' : (g <= 10 ? 'Sedang' : 'Tinggi'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- Status batch (keseluruhan) ---------- */
  function batchStatus(b) {
    if (b.bs) return b.bs;
    var failed = b.st.some(function (s) { return s.s === 'Gagal'; });
    if (failed) return 'Gagal';
    var done = b.st.every(function (s) { return s.s === 'Selesai'; });
    return done ? 'Selesai' : 'Menunggu';
  }
  function batchStatusClass(bs) {
    if (bs === 'Selesai') return 'done';
    if (bs === 'Menunggu') return 'doing';
    if (bs === 'Gagal') return 'fail';
    return 'low';
  }
  function bannerClass(bs) {
    if (bs === 'Selesai') return 'ok';
    if (bs === 'Gagal') return 'fail';
    if (bs === 'Kualitas rendah') return 'low';
    return 'pending';
  }

  /* ---------- Decode batch dari URL ---------- */
  function decodeBatch(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function readBatchFromUrl() {
    var q = new URLSearchParams(location.search);
    var demoCode = q.get('demo');
    if (demoCode) {
      for (var i = 0; i < DEMOS.length; i++) {
        if (DEMOS[i].b === demoCode) return { batch: DEMOS[i], fromUrl: true };
      }
      return { batch: null, fromUrl: true, notFound: true, notFoundCode: demoCode };
    }
    try {
      var enc = q.get('batch');
      if (!enc) return { batch: DEMO, fromUrl: false };
      var b = decodeBatch(enc);
      if (!b || !b.b || !Array.isArray(b.st) || !b.st.length) return { batch: null, fromUrl: true, notFound: true, notFoundCode: 'tautan batch ini' };
      return { batch: b, fromUrl: true };
    } catch (e) {
      return { batch: null, fromUrl: true, notFound: true, notFoundCode: 'tautan batch ini' };
    }
  }

  /* ---------- Ilustrasi tahapan (placeholder SVG) ---------- */
  var STAGE_ART = {
    Petik: '<svg viewBox="0 0 360 120" width="100%" height="120" preserveAspectRatio="xMidYMid slice"><rect width="360" height="120" fill="#F3E2C7"/><circle cx="60" cy="60" r="34" fill="#C0392B"/><circle cx="110" cy="78" r="26" fill="#A93226"/><circle cx="155" cy="52" r="30" fill="#C0392B"/><circle cx="52" cy="52" r="8" fill="#E74C3C"/><circle cx="148" cy="44" r="7" fill="#E74C3C"/><path d="M60 26 Q 90 10 130 22 M110 52 Q 150 30 190 40" stroke="#1E5631" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="95" cy="18" rx="16" ry="8" fill="#2E7D32" transform="rotate(-20 95 18)"/><ellipse cx="165" cy="30" rx="16" ry="8" fill="#2E7D32" transform="rotate(15 165 30)"/><text x="300" y="112" text-anchor="end" font-size="12" font-weight="700" fill="#7B4B2A">PETIK</text></svg>',
    Jemur: '<svg viewBox="0 0 360 120" width="100%" height="120" preserveAspectRatio="xMidYMid slice"><rect width="360" height="120" fill="#FDEBD0"/><circle cx="300" cy="32" r="22" fill="#F5B041"/><circle cx="300" cy="32" r="30" fill="#F5B041" opacity=".25"/><rect x="30" y="70" width="300" height="34" rx="6" fill="#A9713F"/><circle cx="70" cy="82" r="9" fill="#6E4A2F"/><circle cx="100" cy="90" r="9" fill="#7D5A3A"/><circle cx="130" cy="82" r="9" fill="#6E4A2F"/><circle cx="160" cy="90" r="9" fill="#7D5A3A"/><circle cx="190" cy="82" r="9" fill="#6E4A2F"/><circle cx="220" cy="90" r="9" fill="#7D5A3A"/><circle cx="250" cy="82" r="9" fill="#6E4A2F"/><circle cx="280" cy="90" r="9" fill="#7D5A3A"/><path d="M30 70 L60 44 M90 70 L120 44 M150 70 L180 44 M210 70 L240 44 M270 70 L300 44" stroke="#8D6E63" stroke-width="3"/><text x="300" y="112" text-anchor="end" font-size="12" font-weight="700" fill="#7B4B2A">JEMUR</text></svg>',
    Kemas: '<svg viewBox="0 0 360 120" width="100%" height="120" preserveAspectRatio="xMidYMid slice"><rect width="360" height="120" fill="#E8F5E9"/><rect x="120" y="28" width="120" height="76" rx="8" fill="#1E5631"/><rect x="132" y="40" width="96" height="52" rx="4" fill="#E8F5E9"/><text x="180" y="62" text-anchor="middle" font-size="11" font-weight="700" fill="#1E5631">ARABIKA GAYO</text><text x="180" y="78" text-anchor="middle" font-size="10" fill="#3E6B4F">100% &middot; Bener Meriah</text><circle cx="255" cy="28" r="16" fill="#fff" stroke="#1E5631" stroke-width="2"/><path d="M247 28 h16 M255 20 v16" stroke="#1E5631" stroke-width="2"/><text x="300" y="112" text-anchor="end" font-size="12" font-weight="700" fill="#1E5631">KEMAS</text></svg>'
  };

  function stageArt(name) {
    if (STAGE_ART[name]) return STAGE_ART[name];
    return '<svg viewBox="0 0 360 120" width="100%" height="120" preserveAspectRatio="xMidYMid slice"><rect width="360" height="120" fill="#E8F5E9"/><circle cx="60" cy="60" r="26" fill="#1E5631" opacity=".18"/><circle cx="300" cy="30" r="18" fill="#1E5631" opacity=".12"/><text x="300" y="112" text-anchor="end" font-size="12" font-weight="700" fill="#1E5631">' + esc(String(name).toUpperCase()) + '</text></svg>';
  }

  /* ---------- Render halaman verifikasi ---------- */
  function statusClass(s) {
    if (s === 'Selesai') return 'done';
    if (s === 'Berlangsung' || s === 'Menunggu') return 'doing';
    if (s === 'Gagal') return 'fail';
    if (s === 'Dibatalkan') return 'cancel';
    return 'todo';
  }
  function stageMark(s) {
    if (s === 'Selesai') return '\u2713 ';
    if (s === 'Gagal') return '\u2715 ';
    return '';
  }
  function renderBuyer(b) {
    var bs = batchStatus(b);
    document.getElementById('batchChip').textContent = b.b;
    document.getElementById('heroTitle').innerHTML = esc(b.v.replace('100% ', '')) + '<br>Kebun ' + esc(b.o.split(',')[0]);
    document.getElementById('heroDates').textContent = 'Dipanen ' + fmtDate(b.hp) + ' \u00B7 ' + (b.kp ? 'Dikemas ' + fmtDate(b.kp) : 'Belum dikemas');
    document.getElementById('chipKafein').textContent = b.k != null ? b.k + ' mg \u00B7 ' + kafeinLabel(b.k) : 'Belum diukur';
    document.getElementById('chipGula').textContent = b.s != null ? b.s + ' g \u00B7 ' + gulaLabel(b.s) : 'Belum diukur';
    document.getElementById('chipProcess').textContent = b.p ? cap(b.p) : 'Belum ditentukan';
    document.getElementById('chipRoast').textContent = b.r ? fmtDate(b.r) : 'Belum di-roast';

    var banner = document.getElementById('statusBanner');
    var bannerTitle = {
      'Selesai': '\u2713 Batch selesai — kualitas memenuhi standar',
      'Gagal': '\u2715 Batch gagal — ditolak',
      'Menunggu': '\u25F7 Batch sedang berjalan',
      'Kualitas rendah': '! Batch selesai — kualitas di bawah standar'
    }[bs] || bs;
    banner.className = 'status-banner ' + bannerClass(bs);
    banner.innerHTML = '<strong>' + esc(bannerTitle) + '</strong>' + (b.bn ? '<span>' + esc(b.bn) + '</span>' : '');
    banner.hidden = false;

    var auth = document.getElementById('authLine');
    if (bs === 'Gagal') {
      auth.innerHTML = '<span class="check bad" aria-hidden="true">\u2715</span> Batch ini ditolak — tidak layak jual. Lihat alasan di bawah.';
    } else if (bs === 'Kualitas rendah') {
      auth.innerHTML = '<span class="check warn" aria-hidden="true">!</span> Kualitas di bawah standar — harga disesuaikan. Data tetap terverifikasi.';
    } else if (bs === 'Menunggu') {
      auth.innerHTML = '<span class="check" aria-hidden="true">\u25F7</span> Batch sedang berjalan — data diperbarui saat tahapan selesai.';
    } else {
      auth.innerHTML = '<span class="check" aria-hidden="true">\u2713</span> Bukti foto + GPS kebun asli &middot; 100% Arabika murni';
    }

    document.getElementById('factOrigin').textContent = b.o;
    document.getElementById('factVariety').textContent = b.v;
    document.getElementById('factArea').textContent = (b.w || '—') + ' (kebun keluarga)';
    document.getElementById('factGps').textContent = gpsStr(b.g);

    function paramVal(v, unit) { return v != null ? fmtNum(v) + ' ' + unit : '—'; }
    var params = [
      { label: 'Kadar air', value: paramVal(b.m, '%'), sub: b.m != null ? 'kadar air biji' : 'belum diukur' },
      { label: 'Durasi jemur', value: paramVal(b.d, 'hari'), sub: b.d ? 'penjemuran' : 'belum dimulai' },
      { label: 'Tingkat cacat', value: paramVal(b.c, '%'), sub: b.c != null ? 'biji cacat' : 'belum diukur' },
      { label: 'Ketinggian kebun', value: paramVal(b.a, 'mdpl'), sub: 'di atas permukaan laut' },
      { label: 'Metode olahan', value: b.p ? cap(b.p) : '—', sub: 'proses pascapanen' },
      { label: 'Level roast', value: b.l ? cap(b.l) : '—', sub: b.l ? 'tingkat sangrai' : 'belum di-roast' },
      { label: 'Kafein', value: b.k != null ? fmtNum(b.k) + ' mg' : '—', sub: b.k != null ? 'per sajian \u00B7 ' + kafeinLabel(b.k) : 'belum diukur' },
      { label: 'Gula', value: b.s != null ? fmtNum(b.s) + ' g' : '—', sub: b.s != null ? 'per sajian \u00B7 ' + gulaLabel(b.s) : 'belum diukur' }
    ];
    document.getElementById('paramsGrid').innerHTML = params.map(function (p) {
      return '<div class="param"><span>' + esc(p.label) + '</span><strong>' + esc(p.value) + '</strong><em>' + esc(p.sub) + '</em></div>';
    }).join('');
    document.getElementById('demoNote').hidden = !b.demo;

    document.getElementById('stageList').innerHTML = b.st.map(function (st, i) {
      var art = stageArt(st.n);
      return '<article class="stage">' +
        '<div class="stage-art" role="img" aria-label="Ilustrasi tahap ' + esc(st.n) + '">' + art + '</div>' +
        '<div class="stage-body">' +
        '<div class="stage-head"><h3>' + (i + 1) + '. ' + esc(st.n) + '</h3><span class="status ' + statusClass(st.s) + '">' + stageMark(st.s) + esc(st.s) + '</span></div>' +
        (st.t ? '<p>' + esc(st.t) + '</p>' : '') +
        '<p class="meta">Tanggal: ' + esc(st.d ? fmtDate(st.d) : 'Belum dijadwalkan') + '<br>GPS: ' + esc(gpsStr(st.g)) + ' &middot; Foto + timestamp</p>' +
        '</div></article>';
    }).join('');

    document.getElementById('farmerAvatar').textContent = (b.f || '?').charAt(0).toUpperCase();
    document.getElementById('farmerName').textContent = b.f;
    document.getElementById('farmerBio').textContent = 'Petani kopi skala kecil, mengelola kebun keluarga ' + (b.w || '') + ' di ' + b.o + '. Panen dan olahan dicatat lewat foto di JejakPanen, bukan lagi sekadar ingatan \u2014 supaya pembeli bisa melihat langsung asal kopinya.';
    document.getElementById('verifyFacts').innerHTML = [
      ['Status batch', bs + (b.bn ? ' \u2014 ' + b.bn : '')],
      ['Kode batch', b.b], ['Panen', fmtDate(b.hp)], ['Dikemas / roast date', b.kp ? fmtDate(b.kp) : 'Belum dikemas'],
      ['Varietas', b.v], ['Asal kebun', b.o + ' \u2014 ' + gpsStr(b.g)],
      ['Tahapan tercatat', b.st.map(function (s) { return s.n + ' (' + s.s + ')'; }).join(', ')]
    ].map(function (row) {
      return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
    }).join('');
    document.getElementById('footBatch').textContent = 'Batch ' + b.b;
    document.title = 'JejakPanen — ' + b.v + ' ' + b.b;
  }

  /* ---------- Tampilan ---------- */
  var views = { buyer: document.getElementById('view-buyer'), notfound: document.getElementById('view-notfound') };
  function showView(name) {
    Object.keys(views).forEach(function (k) {
      views[k].classList.toggle('active', k === name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Toast + bagikan ---------- */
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
  function shareCurrent() {
    var data = { title: document.title, text: 'Ketertelusuran kopi JejakPanen — ' + currentBatch.b, url: location.href };
    if (navigator.share) {
      navigator.share(data).catch(function (err) { if (err && err.name !== 'AbortError') copyText(location.href); });
    } else copyText(location.href);
  }
  var currentBatch = DEMO;
  document.querySelectorAll('#shareBtn, #shareBtn2').forEach(function (btn) {
    btn.addEventListener('click', shareCurrent);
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
  var parsed = readBatchFromUrl();
  if (parsed.notFound) {
    document.getElementById('notFoundText').textContent = 'Kode batch "' + parsed.notFoundCode + '" tidak ditemukan atau tautannya tidak valid.';
    showView('notfound');
  } else {
    currentBatch = parsed.batch;
    renderBuyer(parsed.batch);
    showView('buyer');
  }
})();
