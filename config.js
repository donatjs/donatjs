/* Konfigurasi OCW-PBO (data saja; tanpa kode). Semua modul bersama di https://kit.donat.id/ membaca berkas ini:
   appInfo = identitas, awalan localStorage, kop cetak, profil bawaan. appModul = halaman daftar (crud.js).
   appHitung = kolom hitung. appCetak = dokumen cetak. appLaporan = laporan. appBeranda = beranda dan dashboard.
   menuData = menu dan rute. Skema tabel ada di ocw.data.js. Format lengkap: README.md kit. */
var appInfo = {
  "nama": "OCW-PBO",
  "organisasi": "Open Courseware PBO",
  "deskripsi": "Open courseware Pemrograman Berorientasi Objek: kurikulum 16 pertemuan, ujian, hasil, dan sertifikat dari satu dataset.",
  "prefix": "ocwpbo",
  "login": true,
  "warna": {"Terbit": "#2e9e5b", "Dibuka": "#e0a100", "Lulus": "#2e9e5b", "Remedial": "#e0a100", "Dicabut": "#d64545"},
  "kop": {
    "logo": "",
    "kota": "Kota",
    "alamat": ["Alamat lengkap institusi", "Telp 021-0000-0000 | ocw@example.com"]
  },
  "profil": {
    "nama": "Nama Dosen",
    "jabatan": "Dosen Pengampu",
    "peran": "Administrator",
    "unit": "Program Studi",
    "email": "ocw@example.com",
    "telepon": "0812-0000-0000",
    "bio": "Ganti isi profil ini di config.js (appInfo.profil)."
  }
};

/* appDb = koneksi database Cloudflare D1 lewat API bersama (api/, Worker "api"). Data saja.
   Dibaca api.js (folder aplikasi ini): memuat tabel dari D1 setelah login dan mengirim tulisan lewat REST.
   JANGAN taruh JWT_SECRET atau password di sini: berkas ini dikirim ke browser.
   database dan databaseId harus sama dengan [[d1_databases]] di api/wrangler.toml; tabel harus masuk ALLOWED_TABLES di sana.
   Skema dan akun awal: skema.sql. Login: POST {apiUrl}{login} {email, password} -> token Bearer; peran dari tabel pengguna. */
var appDb = {
  "jenis": "d1",
  "apiUrl": "https://api.donatjs.workers.dev",
  "login": "/auth/login",
  "worker": "api",
  "binding": "DB",
  "database": "ocw",
  "databaseId": "0b6678bb-0b56-4fa8-b6fd-0373e223ef4d",
  "skema": "skema.sql",
  "tabel": ["pengguna", "bagian", "modul", "peserta", "ujian", "soal", "hasil", "sertifikat"]
};

/* appAkses = login multi peran (auth.js). Peran akun = kolom "peran" pada baris tabel pengguna yang emailnya sama dengan email login.
   Peran: admin (semua menu), dosen (kelola kurikulum, ujian, hasil, sertifikat; tanpa Pengguna), mahasiswa (baca saja; hanya data miliknya).
   Menu dan saringan baris di sini hanya tampilan; hak akses sebenarnya ditegakkan server (ACL di api/wrangler.toml, harus selaras dengan aturan ini).
   Akun dibuat admin di halaman Pengguna (kolom Sandi); pendaftaran mandiri dinonaktifkan oleh api.js. */
var appAkses = {
  "tb": "pengguna", "email": "email", "peran": "peran", "bawaan": "mahasiswa",
  "aturan": {
    "admin": {"menu": "*", "profil": {"jabatan": "Administrator", "unit": "Program Studi"}},
    "dosen": {
      "menu": ["beranda", "dashboard", "profil", "m_bagian-m_bagian", "m_modul-m_modul", "m_peserta-m_peserta", "m_ujian-m_ujian", "m_hasil-m_hasil", "m_sertifikat-m_sertifikat", "lap-modul", "lap-nilai", "lap-sertifikat"],
      "profil": {"jabatan": "Dosen Pengampu", "unit": "Program Studi"}
    },
    "mahasiswa": {
      "menu": ["beranda", "profil", "m_modul-m_modul", "m_hasil-m_hasil", "m_sertifikat-m_sertifikat"],
      "baca": true, "milik": "peserta_id",
      "baris": {"hasil": "peserta_id", "sertifikat": "peserta_id", "soal": "-"},
      "lingkup": "Hanya nilai dan sertifikat milik sendiri.",
      "profil": {"jabatan": "Mahasiswa, NIM {nim}", "unit": "Peserta OCW-PBO"}
    }
  }
};

var appModul = {
  "m_bagian": {"tb":"bagian","judul":"Bagian","sub":"Empat bagian kurikulum; modul ada di tab","cols":["kode","nama","urutan","#jml_modul","status"],"anak":[{"tb":"modul","cols":["kode","nama","pertemuan","durasi","status"]}]},
  "m_modul": {"tb":"modul","judul":"Modul","sub":"Pertemuan kuliah dan ringkasan materi","cols":["kode","nama","bagian_id","pertemuan","durasi","status"],"alur":["Draft","Terbit"]},
  "m_peserta": {"tb":"peserta","judul":"Peserta","sub":"Mahasiswa peserta mata kuliah","cols":["nim","nama","email","status"]},
  "m_ujian": {"tb":"ujian","judul":"Ujian","sub":"UTS dan UAS; soal dan hasil ada di tab","cols":["kode","nama","jenis","mulai","passing","#jml_soal","status"],"alur":["Draft","Dibuka","Selesai"],"anak":[{"tb":"soal","cols":["pertanyaan","kunci"]},{"tb":"hasil","cols":["peserta_id","tgl","nilai","status"]}]},
  "m_hasil": {"tb":"hasil","judul":"Hasil Ujian","sub":"Nilai peserta per ujian (diisi manual)","cols":["ujian_id","peserta_id","tgl","nilai","status"]},
  "m_pengguna": {"tb":"pengguna","judul":"Pengguna","sub":"Akun login dan perannya (admin, dosen, mahasiswa)","cols":["nama","email","peran","peserta_id","status"]},
  "m_sertifikat": {"tb":"sertifikat","judul":"Sertifikat","sub":"Registri sertifikat; cari nomor untuk verifikasi","cols":["nomor","peserta_id","ujian_id","nilai","tgl","status"]}
};

var appHitung = {
  "jml_modul": {"tb":"bagian","t":"Modul","fmt":"angka","n":"modul"},
  "jml_soal": {"tb":"ujian","t":"Soal","fmt":"angka","n":"soal"}
};

var appCetak = {
  "sertifikat": {"judul":"Sertifikat","tb":"sertifikat","nomor":"nomor","tanggal":"tgl","meta":["peserta_id","ujian_id","nilai","status"],"ttd":[["Mengetahui","Nama Dosen","Dosen Pengampu"]],"catatan":["Keaslian sertifikat dapat diverifikasi dengan nomor di atas pada halaman Sertifikat."]}
};

var appLaporan = {
  "modul": {"judul":"Modul per Bagian","sub":"Jumlah modul dan durasi belajar per bagian; chip memilih status","tb":"modul","per":"bagian_id","pJudul":"Bagian","kolom":[["Modul"],["Durasi (menit)","durasi"]],"chip":"status"},
  "nilai": {"judul":"Nilai per Ujian","sub":"Peserta dan jumlah nilai per ujian; chip memilih status kelulusan","tb":"hasil","per":"ujian_id","pJudul":"Ujian","kolom":[["Peserta"],["Jumlah Nilai","nilai"]],"chip":"status"},
  "sertifikat": {"judul":"Sertifikat per Bulan","sub":"Sertifikat yang diterbitkan per bulan; chip memilih status","tb":"sertifikat","per":"tgl","pJudul":"Bulan","kolom":[["Sertifikat"]],"chip":"status"}
};

var appBeranda = {
  "istilah": "Konten",
  "tunggu": "Draft",
  "tungguTeks": "belum terbit",
  "slides": [
    {"kelas":"v0","art":"buku","judul":"OCW-PBO","teks":"Open courseware Pemrograman Berorientasi Objek: {modul} modul dalam {bagian} bagian kurikulum.","tombol":[["Buka Dashboard","dashboard"],["Daftar Modul","m_modul-m_modul"]]},
    {"kelas":"v1","art":"edu","pill":"Ujian","judul":"Dari draft sampai selesai","teks":"UTS dan UAS dikelola dengan alur status. Saat ini {tunggu} konten belum terbit.","tombol":[["Ujian","m_ujian-m_ujian"],["Nilai per Ujian","lap-nilai"]]},
    {"kelas":"v2","art":"card","pill":"Sertifikat","judul":"Registri dan cetak sertifikat","teks":"{sertifikat} sertifikat tercatat. Cari nomornya untuk verifikasi, lalu cetak.","tombol":[["Sertifikat","m_sertifikat-m_sertifikat"],["Sertifikat per Bulan","lap-sertifikat"]]}
  ],
  "kpi": [
    {"nama":"Jumlah Bagian","icon":"database","tb":"bagian"},
    {"nama":"Jumlah Modul","icon":"buku","tb":"modul"},
    {"nama":"Total Durasi (menit)","icon":"calendar","tb":"modul","jumlah":"durasi"},
    {"nama":"Jumlah Peserta","icon":"person","tb":"peserta"}
  ],
  "kpi2": [
    {"nama":"Belum Terbit","icon":"bel","tunggu":1},
    {"nama":"Modul Terbit","icon":"check","tb":"modul","saring":{"status":"Terbit"}},
    {"nama":"Ujian Dibuka","icon":"edu","tb":"ujian","saring":{"status":"Dibuka"}},
    {"nama":"Sertifikat Terbit","icon":"card","tb":"sertifikat","saring":{"status":"Terbit"}}
  ],
  "bar": {"judul":"Durasi Belajar per Bagian (menit)","tb":"modul","per":"bagian_id","jumlah":"durasi","bagi":1,"satuan":"menit"},
  "terbaru": {"tb":"hasil","tgl":"tgl","kolom":["tgl","peserta_id","ujian_id","nilai"]},
  "alur": {"judul":"Satu alur dari kurikulum ke sertifikat","teks":"Modul dan ujian dicatat sekali, lalu dipakai oleh hasil, sertifikat, laporan, dan dashboard.","langkah":[["Bagian dan Modul","Kurikulum 16 pertemuan dalam empat bagian."],["Ujian","UTS dan UAS dengan soal di tab."],["Hasil","Nilai peserta per ujian."],["Sertifikat","Registri, verifikasi lewat nomor, dan cetak."]]}
};

var menuData = {
  "rute": { "beranda": "beranda/beranda/1", "dashboard": "beranda/dashboard/1", "profil": "beranda/profil/1", "m_bagian-m_bagian": "m_bagian/m_bagian/1", "m_modul-m_modul": "m_modul/m_modul/1", "m_peserta-m_peserta": "m_peserta/m_peserta/1", "m_ujian-m_ujian": "m_ujian/m_ujian/1", "m_hasil-m_hasil": "m_hasil/m_hasil/1", "m_sertifikat-m_sertifikat": "m_sertifikat/m_sertifikat/1", "m_pengguna-m_pengguna": "m_pengguna/m_pengguna/1", "lap-modul": "lap/modul/semua", "lap-nilai": "lap/nilai/semua", "lap-sertifikat": "lap/sertifikat/semua" },
  "nav": [
    {"id":1,"parent_id":0,"slot":1,"nama":"Beranda","singkat":"Beranda","deskripsi":"","url":"beranda","ikon":"house"},
    {"id":2,"parent_id":0,"slot":3,"nama":"Dashboard","singkat":"Dashboard","deskripsi":"Ringkasan data","url":"dashboard","ikon":"menu"},
    {"id":3,"parent_id":0,"slot":2,"nama":"Kurikulum","singkat":"Kurikulum","deskripsi":"","url":"","ikon":"buku"},
    {"id":4,"parent_id":3,"nama":"Bagian","singkat":"Bagian","deskripsi":"Bagian kurikulum","url":"m_bagian-m_bagian","ikon":""},
    {"id":5,"parent_id":3,"nama":"Modul","singkat":"Modul","deskripsi":"Pertemuan dan ringkasan materi","url":"m_modul-m_modul","ikon":""},
    {"id":6,"parent_id":0,"slot":4,"nama":"Ujian","singkat":"Ujian","deskripsi":"","url":"","ikon":"edu"},
    {"id":7,"parent_id":6,"nama":"Ujian","singkat":"Ujian","deskripsi":"UTS, UAS, dan soal","url":"m_ujian-m_ujian","ikon":""},
    {"id":8,"parent_id":6,"nama":"Hasil Ujian","singkat":"Hasil","deskripsi":"Nilai peserta","url":"m_hasil-m_hasil","ikon":""},
    {"id":9,"parent_id":0,"slot":4,"nama":"Peserta dan Sertifikat","singkat":"Sertifikat","deskripsi":"","url":"","ikon":"card"},
    {"id":10,"parent_id":9,"nama":"Peserta","singkat":"Peserta","deskripsi":"Mahasiswa peserta","url":"m_peserta-m_peserta","ikon":""},
    {"id":11,"parent_id":9,"nama":"Sertifikat","singkat":"Sertifikat","deskripsi":"Registri dan verifikasi","url":"m_sertifikat-m_sertifikat","ikon":""},
    {"id":12,"parent_id":0,"slot":4,"nama":"Laporan","singkat":"Laporan","deskripsi":"","url":"","ikon":"chart"},
    {"id":13,"parent_id":12,"nama":"Modul per Bagian","singkat":"Modul","deskripsi":"Jumlah modul dan durasi","url":"lap-modul","ikon":""},
    {"id":14,"parent_id":12,"nama":"Nilai per Ujian","singkat":"Nilai","deskripsi":"Nilai per ujian, chip kelulusan","url":"lap-nilai","ikon":""},
    {"id":15,"parent_id":12,"nama":"Sertifikat per Bulan","singkat":"Per Bulan","deskripsi":"Penerbitan sertifikat","url":"lap-sertifikat","ikon":""},
    {"id":17,"parent_id":9,"nama":"Pengguna","singkat":"Pengguna","deskripsi":"Akun dan peran login","url":"m_pengguna-m_pengguna","ikon":""},
    {"id":16,"parent_id":0,"slot":5,"nama":"Profil","singkat":"Profil","deskripsi":"Akun dan hak akses","url":"profil","ikon":"person"}
  ]
};
