// ocw.data.js - skema dan data contoh OCW-PBO (helper _T ada di dataset.js kit).
// MODE DEVELOP: 2 record per tabel (pengguna: 3, satu per peran). Naikkan datasetVersi bila skema berubah.
// pengguna = akun dan peran login (auth.js, appAkses di config.js); peserta_id menautkan akun mahasiswa ke peserta.
// Relasi: modul -> bagian. soal dan hasil -> ujian. hasil dan sertifikat -> peserta dan ujian.
var datasetVersi = "2026-12-11c";

var dataset = {
  // pengguna: login multi peran (admin | dosen | mahasiswa); peserta_id kosong untuk non-mahasiswa.
  // "sandi" hanya kolom form: dikirim ke API, di-hash di server (sandi_salt, sandi_hash di D1), tidak pernah dibaca kembali.
  // Kosongkan sandi saat ubah pengguna = password tidak berubah.
  pengguna: _T("nama|email|peran:option:admin,dosen,mahasiswa|peserta_id:ref:peserta|sandi", [
    ["Administrator", "admin@example.com", "admin", "", ""],
    ["Dosen Pengampu", "dosen@example.com", "dosen", "", ""],
    ["Budi Santoso", "budi@example.com", "mahasiswa", 1, ""]]),

  // kurikulum: 4 bagian, 16 pertemuan (modul)
  bagian: _T("kode|nama|urutan:number|status:option:Aktif,Nonaktif", [
    ["B1", "Fondasi OOP", 1, "Aktif"], ["B2", "Pewarisan, Abstraksi, dan UTS", 2, "Aktif"]]),
  // alur Draft > Terbit; materi lengkap (lines OCW) menunggu modul pembaca materi di kit
  modul: _T("kode|nama|bagian_id:ref:bagian|pertemuan:number|durasi:number|ringkasan:textarea|status:option:Draft,Terbit", [
    ["M01", "Kontrak Kuliah dan Pengantar Pemrograman Berorientasi Objek", 1, 1, 100, "Kontrak kuliah, RPS 16 pertemuan, alasan OOP menjadi standar industri, dan persiapan proyek payung pbo-lab.", "Terbit"],
    ["M05", "Pewarisan dan Polimorfisme", 2, 5, 100, "Inheritance, method overriding, super, dan polimorfisme.", "Draft"]]),

  // slug dan publik: profil publik (verifikasi.html?profil=slug); diaktifkan peserta lewat PUT /saya/publik atau diedit admin
  peserta: _T("nim|nama|email|slug|publik:option:Tidak,Ya|status:option:Aktif,Nonaktif", [
    ["2026001", "Budi Santoso", "budi@example.com", "", "Tidak", "Aktif"], ["2026002", "Ani Wijaya", "ani@example.com", "", "Tidak", "Aktif"]]),

  // ujian: alur Draft > Dibuka > Selesai; penilaian otomatis belum ada di kit (nilai diisi di tabel hasil)
  ujian: _T("kode|nama|jenis:option:UTS,UAS|mulai:date|passing:number|status:option:Draft,Dibuka,Selesai", [
    ["UTS-01", "UTS: Evaluasi Tengah Semester", "UTS", "2026-05-12", 75, "Dibuka"],
    ["UAS-01", "UAS: Evaluasi Akhir Semester", "UAS", "2026-06-20", 75, "Draft"]]),
  // PERHATIAN: kunci jawaban tersimpan terbuka di localStorage (bukan enkripsi)
  soal: _T("ujian_id:ref:ujian|pertanyaan:textarea|opsi_a|opsi_b|opsi_c|opsi_d|kunci:option:A,B,C,D", [
    [1, "Apa tujuan enkapsulasi dalam PBO?", "Menyembunyikan detail internal objek", "Menggandakan kelas", "Menghapus atribut", "Mengubah tipe data", "A"],
    [1, "Kata kunci apa yang dipakai kelas anak untuk memanggil konstruktor induk di JavaScript?", "this", "super", "new", "extends", "B"]],
    function (r) { return r[1]; }),
  hasil: _T("ujian_id:ref:ujian|peserta_id:ref:peserta|tgl:date|nilai:number|status:option:Lulus,Remedial", [
    [1, 1, "2026-05-12", 80, "Lulus"], [1, 2, "2026-05-12", 95, "Lulus"]], "Hasil ujian"),

  // sertifikat: nomor SLS-YYYY-NNN; verifikasi lewat pencarian nomor di daftar
  sertifikat: _T("nomor|peserta_id:ref:peserta|ujian_id:ref:ujian|nilai:number|tgl:date|status:option:Terbit,Dicabut", [
    ["SLS-2026-001", 1, 1, 80, "2026-05-19", "Terbit"], ["SLS-2026-002", 2, 1, 95, "2026-05-19", "Terbit"]],
    function (r) { return r[0]; })
};
