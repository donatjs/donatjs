/* api.js (khusus aplikasi OCW-PBO) - penghubung kit ke API Cloudflare Worker + D1 (config.js: appDb).
   Kit bersama (js.donat.id/kit/) tidak diubah. Berkas ini:
   1. mematikan mode offline kit dan mengganti d.service.req dengan panggilan REST ke API (Bearer token);
   2. mengisi dataset[tb].data dari D1 setelah login (kit membaca dataset secara sinkron); skema form tetap dari ocw.data.js;
   3. mengganti login auth.js dengan POST /auth/login (peran dari tabel pengguna di D1). Daftar dan lupa password dinonaktifkan:
      akun dibuat admin di halaman Pengguna (kolom Sandi), password di-hash di server.
   Urutan muat: SEBELUM auth.js (auth.js membungkus d.service.req); penyesuaian auth dipasang saat DOMContentLoaded.
   Keamanan sebenarnya ada di server (ACL di api/wrangler.toml); saringan menu dan baris di kit hanya tampilan. */
(function () {
  if (!window.appDb || appDb.jenis !== 'd1' || !window.d || !window.dataset) { return; }
  var P = (window.appInfo && appInfo.prefix) ? appInfo.prefix + '.' : '';
  var KT = P + 'api_token';

  var api = window.api = {
    token: function () { try { return localStorage.getItem(KT) || ''; } catch (e) { return ''; } },
    simpan: function (t) { try { if (t) { localStorage.setItem(KT, t); } else { localStorage.removeItem(KT); } } catch (e) {} },

    // panggilan REST; selalu mengembalikan objek JSON API ({ok, data|error, total}) ditambah http = kode status (0 = tidak terhubung)
    req: async function (method, path, body, tanpaToken) {
      var h = { 'Content-Type': 'application/json' }, t = api.token();
      if (t && !tanpaToken) { h.Authorization = 'Bearer ' + t; }
      var res, j;
      try { res = await fetch(appDb.apiUrl + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }); }
      catch (e) { return { ok: false, http: 0, error: 'Tidak dapat terhubung ke server' }; }
      try { j = await res.json(); } catch (e) { j = { ok: false, error: 'Respons server tidak valid' }; }
      j.http = res.status;
      if (res.status === 401 && !tanpaToken) { api.habis(); }
      return j;
    },

    // token ditolak (kedaluwarsa): bersihkan sesi lalu ke halaman Masuk
    habis: function () {
      if (api._habis) { return; } api._habis = true;
      api.simpan(''); api.kosongkan();
      if (window.auth) { auth.db.del('auth_session'); auth.flash = 'Sesi berakhir. Silakan masuk lagi.'; }
      if (window.navigate) { navigate('auth/login/1'); }
      setTimeout(function () { api._habis = false; }, 1000);
    },

    // mahasiswa: aktif/nonaktifkan profil publik sendiri; hasil {ok, data:{publik, slug}}
    profilPublik: function (aktif) { return api.req('PUT', '/saya/publik', { publik: !!aktif }); },

    kosongkan: function () { Object.keys(dataset).forEach(function (tb) { dataset[tb].data = []; }); },

    // baca satu tabel penuh (halaman 1000 baris); 403/404 = tabel tidak boleh dibaca peran ini -> kosong
    muatTabel: async function (tb) {
      var rows = [], page = 1;
      for (;;) {
        var j = await api.req('GET', '/' + tb + '?limit=1000&page=' + page);
        if (!j.ok) { if (j.http === 403 || j.http === 404) { rows = []; break; } throw new Error((j.error || 'Gagal membaca ' + tb) + ' (' + tb + ')'); }
        rows = rows.concat(j.data);
        if (!j.data.length || rows.length >= j.total) { break; }
        page++;
      }
      // kit memakai '' untuk nilai kosong; kolom form-saja (mis. sandi) tidak ada di API
      var ks = dataset[tb].tipe.map(function (t) { return t.id; });
      rows.forEach(function (r) { ks.forEach(function (k) { if (r[k] === null || r[k] === undefined) { r[k] = ''; } }); });
      dataset[tb].data = rows;
    },
    muat: async function () {
      try { await Promise.all((appDb.tabel || Object.keys(dataset)).map(api.muatTabel)); return true; }
      catch (e) { if (window.d && d.info) { d.info(e.message); } return false; }
    },

    // isi form kit -> body API: angka jadi Number, ref kosong jadi null, sandi kosong tidak dikirim, id tidak dikirim
    bersih: function (tb, data) {
      var o = {};
      dataset[tb].tipe.forEach(function (t) {
        if (t.id === 'id' || !data || !(t.id in data)) { return; }
        var v = data[t.id];
        if (t.nama === 'number' || t.nama === 'rp') { v = (v === '' || v == null) ? 0 : Number(v); }
        else if (t.nama === 'ref') { v = (v === '' || v == null) ? null : Number(v); }
        else if (v == null) { v = ''; }
        if (t.id === 'sandi' && v === '') { return; }
        o[t.id] = v;
      });
      return o;
    },
    // create | update | delete ke API lalu muat ulang tabel; mengembalikan '' bila sukses, selain itu pesan galat
    tulis: async function (param, tb) {
      var j, id = param.id;
      if (param.mod === 'create') { j = await api.req('POST', '/' + tb, api.bersih(tb, param.data)); }
      else if (param.mod === 'update') { j = await api.req('PUT', '/' + tb + '/' + encodeURIComponent(id), api.bersih(tb, param.data)); }
      else if (param.mod === 'delete') {
        var ids = String(id).split(',');
        for (var i = 0; i < ids.length; i++) { j = await api.req('DELETE', '/' + tb + '/' + encodeURIComponent(ids[i])); if (!j.ok) { break; } }
      } else { return 'Operasi tidak dikenal'; }
      var pesan = j && j.ok ? '' : ((j && j.error) || 'Gagal menyimpan');
      if (pesan && d.info) { d.info(pesan); }
      try { await api.muatTabel(tb); } catch (e) {}
      return pesan;
    }
  };

  // ---- pintu data kit: dari mode offline (localStorage) ke API ----
  d.service.offline = false;
  d.service.loaded = true;   // jangan muat dataset dari localStorage
  api.kosongkan();           // data contoh di ocw.data.js hanya untuk skema; isi sebenarnya dari D1
  d.service.req = function (param, callback) {
    var tb = param.mod === 'table' ? param.nama : param.t, T = dataset[tb];
    var balas = function (ok, msg) { callback(JSON.stringify({ status: ok, msg: msg || '', tb: tb, tipe: T ? T.tipe : [], data: T ? T.data : [] })); };
    if (!T) { balas(false, 'tabel tidak ada'); return; }
    if (param.mod === 'table') { balas(true); return; }
    api.tulis(param, tb).then(function (pesan) { balas(!pesan, pesan); });
  };

  // ---- penyesuaian auth.js (ada setelah semua skrip dimuat) ----
  function pasangAuth() {
    var A = window.auth; if (!A) { return Promise.resolve(); }
    A.login = async function (ev) {
      ev.preventDefault();
      try { return await masuk(ev); }
      catch (e) { console.error('Login error:', e); A.msg('Gagal memproses login: ' + (e && e.message ? e.message : e)); A.refreshCap(); return false; }
    };
    var masuk = async function (ev) {
      var left = A.lockLeft();
      if (left > 0) { A.msg('Terlalu banyak percobaan. Coba lagi dalam ' + left + ' detik.'); return false; }
      if (!A.checkCap()) { return false; }
      var email = d.gebi('au-email').value.trim().toLowerCase(), pw = d.gebi('au-pw').value;
      var j = await api.req('POST', appDb.login, { email: email, password: pw }, true);
      if (!j.ok) {
        if (j.http !== 401) { A.msg(j.error || 'Gagal masuk.'); A.refreshCap(); return false; }
        var f = A.db.get('auth_fail', { n: 0, until: 0 }); f.n++;
        if (f.n >= A.MAX_TRY) { f = { n: 0, until: Date.now() + A.LOCK_MS }; A.msg('Terlalu banyak percobaan. Akun dikunci ' + (A.LOCK_MS / 1000) + ' detik.'); }
        else { A.msg('Email atau password salah. Sisa percobaan: ' + (A.MAX_TRY - f.n) + '.'); }
        A.db.set('auth_fail', f); A.refreshCap();
        return false;
      }
      api.simpan(j.data.token); A.db.del('auth_fail');
      A.db.set('auth_session', { email: String(j.data.user.email).toLowerCase(), name: j.data.user.nama, at: Date.now() });
      var ok = await api.muat();
      if (!ok) { api.simpan(''); A.db.del('auth_session'); return false; }
      // auth.izin ada di kit terbaru; bila kit di server masih lama, jatuh ke beranda (aman untuk semua peran)
      var tujuan = (typeof A.izin === 'function' && A.izin('beranda', 'dashboard')) ? A.rute.setelah : A.rute.beranda;
      navigate(tujuan);
      return false;
    };
    var keluar = A.logout;
    A.logout = function () { api.simpan(''); api.kosongkan(); keluar.call(A); };
    var tutup = function () {
      A.shell('Akun dikelola administrator', 'Pendaftaran dan reset password tidak tersedia di sini.',
        '<p>Hubungi administrator untuk membuat akun atau mengganti password.</p>' +
        '<p class="au-links"><a href="javascript:void(0)" onclick="navigate(\'auth/login/1\')">Kembali ke Masuk</a></p>');
    };
    ['register', 'forgot', 'reset'].forEach(function (k) { A.controller[k] = tutup; });

    var f = document.querySelector('#menu .sidebar-footer');
    if (f && window.appInfo) { f.textContent = appInfo.organisasi + ' · Cloudflare D1'; }

    // sesi lama tanpa token tidak berlaku; dengan token, muat data lalu gambar ulang halaman
    if (A.session() && !api.token()) { A.db.del('auth_session'); }
    if (api.token()) { return api.muat().then(function (ok) { if (!ok) { api.simpan(''); A.db.del('auth_session'); } }); }
    return Promise.resolve();
  }
  document.addEventListener('DOMContentLoaded', function () {
    pasangAuth().then(function () { if (window.url) { window.url(); } });
  });
})();
