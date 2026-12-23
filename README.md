# Monitoring Bahan Ajar

Aplikasi web statis (React + Vite + Tailwind CSS v4) untuk membaca dan mengelola basis data
Google Sheets **Data Bahan Ajar** melalui Web App Google Apps Script yang sudah ada.
Tidak ada backend tambahan: semua request dikirim langsung dari browser ke Apps Script dan
ditandatangani **HMAC-SHA256** (timestamp + nonce).

## Halaman

| Menu | Isi |
| --- | --- |
| **Bahan Ajar** | Header halaman "Monitoring Bahan Ajar" berisi tombol **Sinkronkan ulang**, **Ekspor CSV** (hasil filter), dan **Tambah bahan ajar**; strip 4 angka (total, selesai 100%, dalam proses, rata-rata progres) yang mengikuti hasil pencarian/filter; panel tabel dengan pencarian, filter jenis/progress/ND/tahun SK/prodi, urutan (9 pilihan), menu **Detail** untuk buka/tutup semua detail baris, paginasi (10/25/50/semua), tabel desktop 7 kolom dengan baris detail yang bisa dibuka per baris (jenis + prodi, penyusun, status & ND honor, terbit & semua SK, catatan), kartu mobile, halaman **detail** (penuh, dengan tombol kembali + riwayat), halaman **edit** (penuh), dan hapus (soft delete). Similarity dihitung otomatis saat judul diketik dan bisa ditimpa manual. |
| **Monitoring** | Pantau dokumen yang sudah dibuat untuk setiap judul buku dalam satu daftar: 5 angka ringkasan (judul, ND ke KEU selesai, SK tersedia, judul punya checklist, judul punya honor), pencarian lintas judul & isi dokumen, kolom **Status penulisan** (Selesai, Usulan Baru, Proses Pengerjaan, Revisi, Draft, Drop) bersama ND ke KEU, SK semua tahun, checklist, persekot, dan honor, pengurutan dengan **klik header kolom tabel** (naik/turun) atau kontrol urutan + tombol arah (tersedia juga di mobile), tabel desktop + kartu mobile, paginasi, lalu halaman **detail per judul** berisi ND ke KEU (`ND_KE_KEU`), **SK semua tahun** dari `DAFTAR_SK` (urut tahun terbaru, tautan dibuka di tab baru), **daftar checklist**, **persekot** (`Segera`), dan **daftar honor** beserta total dibayarkan setelah potongan PPh. Semua data diagregasi otomatis dari record Bahan Ajar, sheet `Checklist`, dan sheet `Honor` - tidak ada sheet atau aksi backend baru. |
| **Tambah** | Dua tab: **Isi manual** (form tambah halaman penuh, validasi kolom wajib) dan **Impor Excel** (unduh template `.xlsx`, unggah file, pratinjau baris valid/tidak valid, impor berurutan dengan progres `Mengimpor x/y`, laporan berhasil/gagal/dilewati per baris). Tombol "Tambah bahan ajar" di header halaman Bahan Ajar dan empty state selalu membuka tab Isi manual. |
| **Data Hapus** | Tabel data di sheet `obselete` beserta tanggal hapus (`DELETED_AT`), pencarian, filter jenis/prodi/periode, urutan, paginasi, halaman detail arsip, dan pulihkan satu per satu. Data arsip lama tanpa `DELETED_AT` ditampilkan "Tidak tercatat" dan tetap bisa dipulihkan. Tidak ada hapus permanen dan tidak ada pulihkan massal. |
| **Administrasi** | Tab **Daftar checklist** (aktif): daftar checklist kelengkapan tiap bahan ajar, ringkasan, pencarian, paginasi, pilih bahan ajar dari database, form isian halaman penuh (identitas + 24 butir bagian A/B/C sesuai template `Lembar Checklist.docx`), pilihan nama Penulis/Reviewer Keilmuan/Editor/Editor Tata Letak dari **tim bahan ajar yang dipilih** (bisa lebih dari satu orang, tanpa prefill), halaman detail, **Simpan & Cetak**, edit, dan hapus. Tab **Daftar honor** (aktif): daftar dokumen honor per bahan ajar, ringkasan total, pencarian, tabel/kartu, pilih bahan ajar, form penerima dari tim penyusun, perhitungan Bruto/Pot PPh/Dibayarkan, **Simpan & Cetak**, detail, edit, hapus. Tab **Persekot** masih berlabel **Segera**. |
| **Pengaturan** | Form koneksi (URL Web App + Signature Key) dengan **Uji koneksi wajib berhasil sebelum Simpan**, status koneksi aktif, **Referensi honor** (tarif awal per peran + nama/NIP empat pejabat penanda tangan, tersimpan di sheet `Referensi`), interval sinkron otomatis (Manual / 5 / 15 menit), pilihan tema (Terang / Gelap / Ikut sistem), reset preferensi lokal, dan keluar dari perangkat. |

Detail dan edit bukan dialog/drawer: keduanya tampil sebagai halaman penuh di dalam `<main>` dengan
tombol kembali. Saat halaman detail/edit terbuka, daftar di belakangnya tetap terpasang
(tersembunyi) sehingga pencarian, filter, urutan, dan halaman tidak hilang ketika kembali.

Setiap kali bahan ajar diedit dan disimpan, **Riwayat perubahan** menambah satu entri berisi
rincian tiap kolom yang berubah dengan format `Kolom: nilai lama → nilai baru` (satu baris per
kolom, ditampilkan sebagai daftar butir di halaman detail). Riwayat ini dihitung di server
(`updateData` pada `appscript-with-deleted-at.txt`), jadi backend perlu diterapkan ulang
(Deploy -> New version) agar rincian lengkap mulai tercatat.

## Halaman masuk

Layar masuk memakai tata letak dua kolom: kolom kiri berisi ilustrasi lengkungan arsitektural
(`public/login-hero.webp`) yang memenuhi kolom dengan efek blur lembut di tepi atas/bawah, kolom
kanan berisi form **Masuk** (kata sandi/Signature Key dengan tombol tampilkan/sembunyikan, opsi
"Tetap masuk di perangkat ini", tombol **Masuk**, serta panel lipat **Alamat server** untuk URL
Web App); versi aplikasi tampil kecil di footer. Seluruh warna memakai token tema sehingga ikut
terang/gelap. Di layar kecil ilustrasi tampil di atas form.

## Tema

Tema diatur di **Pengaturan** (Terang / Gelap / Ikut sistem) dan berlaku untuk seluruh halaman,
termasuk halaman masuk. Tema **Gelap** memakai palet abu-abu dan hitam netral: latar halaman
`#101414`, kartu/panel `#181c1c`, inset & header tabel `#262b2a`, sidebar `#0b0f0e`, garis
`#2b3433`/`#3e4947`, teks `#e0e3e1`/`#bdc9c6`/`#8b9795`, dengan aksen biru terang `#6cb6ff`.
Tema terang memakai palet biru (primer `#0b5cd6`, latar `#f2f5f8`, kartu putih) yang senada
dengan ilustrasi halaman masuk; warna status sukses (`ok`) juga biru azure.
Warna bilah browser (`meta theme-color`) ikut berubah mengikuti tema aktif. Semua token warna
berada di `src/styles.css` (`:root` untuk terang, `:root[data-theme="dark"]` untuk gelap), jadi
tidak ada warna khusus tema yang ditulis langsung di komponen.

## Monitoring dokumen

Menu **Monitoring** merangkum dokumen tiap judul buku tanpa input baru:

- **Status penulisan** - dari kolom `PROGRESS_PENULISAN` bahan ajar (`Usulan Baru`,
  `Proses Pengerjaan`, `Revisi`, `Draft`, `Selesai`, `Drop`), ditampilkan sebagai badge
  berwarna di kartu mobile dan kolom **Status** di tabel desktop. Baik kartu mobile maupun tabel
  desktop hanya memuat badge prodi (badge jenis dihilangkan); checklist & honor bernilai `-`
  bila belum ada dan berupa ikon centang bila dokumennya sudah dibuat (jumlah, waktu
  "Diperbarui", dan nominal "Dibayar" tetap tersedia untuk pembaca layar dan tooltip).
- **ND ke KEU** - dari kolom `ND_KE_KEU` bahan ajar (`Kirim`, `Dalam Proses`, `Belum`,
  `Tanpa Honor`). Angka ringkasan "ND ke KEU" menghitung judul berstatus `Kirim` atau
  `Tanpa Honor`.
- **SK semua tahun** - seluruh entri kolom `DAFTAR_SK` (format JSON), diurutkan dari tahun
  terbaru; tautan `http(s)://` atau domain tanpa skema dinormalkan, selain itu hanya tampil
  sebagai teks.
- **Daftar checklist** - semua dokumen di sheet `Checklist` dengan `ID_BAHAN_AJAR` yang sama,
  lengkap dengan progres butir diperiksa/Ada/Tidak.
- **Persekot** - masih berlabel **Segera** (belum ada data).
- **Daftar honor** - semua dokumen di sheet `Honor` untuk judul tersebut; nominal
  "Dibayarkan" memakai `hitungHonorTotals` (Bruto - Pot PPh).

Pencarian mencocokkan judul, ID, jenis, prodi, tim penyusun, status ND, serta isi SK,
checklist, dan honor yang tertaut. Nilai agregat (`buildMonitoring`, `monitoringStats`,
`filterMonitoring`, `sortMonitoring` di `src/lib/monitoring.ts`) murni dibaca dari store yang
sudah ada, jadi tidak perlu mengubah `appscript-with-deleted-at.txt` atau menambah aksi baru.

Tabel dapat diurutkan dengan mengklik header kolom **Bahan Ajar**, **Status**, **ND ke KEU**,
**SK Semua Tahun**, **Checklist**, atau **Honor** (klik lagi untuk membalik arah; `aria-sort`
menunjukkan kolom dan arah aktif). Arah bawaan: teks/status naik, tahun SK/checklist/honor turun.
Di layar kecil (kartu), gunakan select **Urutkan daftar dokumen** (Judul, Status penulisan,
ND ke KEU, SK semua tahun, Daftar checklist, Daftar honor, Terakhir diperbarui, Jumlah dokumen)
bersama tombol panah arah urutan; keduanya tersinkron dengan header tabel.

## Impor Excel

Template dibuat langsung di browser dari skema yang sama dengan parser impor (`src/lib/excel-schema.ts`),
jadi nama kolom tidak akan saling menyimpang. Template berisi dua sheet:

- **Bahan Ajar** - baris header saja (17 kolom) dengan baris pembeku di baris pertama.
- **Petunjuk** - langkah pengisian, daftar kolom (wajib/opsional), pilihan nilai yang valid, dan
  contoh isian ilustratif (bukan data untuk diimpor).

Kolom wajib: `Judul`, `Jenis Bahan Ajar`, `Prodi`, `Progress Penulisan`, `ND ke KEU`.
Kolom opsional: `Sudah Terbit`, `Similarity`, `Total Honor`, `Tim Eksternal BPPK`, `Tim Penyusun`,
`Catatan`, `Tahun SK 1`/`Tautan SK 1` sampai `Tahun SK 3`/`Tautan SK 3`.

Aturan validasi dan perilaku impor:

- File harus `.xlsx` (bukan `.xls`/`.csv`), tidak kosong, maksimal 10 MB dan 1.000 baris data.
- Sheet dipilih dari sheet pertama yang baris pertamanya memuat kolom `Judul`; nama header tidak
  peka huruf besar/kecil dan mengenali beberapa alias (mis. `Jenis` untuk `Jenis Bahan Ajar`).
- Nilai `Jenis Bahan Ajar`, `Prodi`, `Progress Penulisan`, dan `ND ke KEU` dinormalisasi ke opsi
  kanonik; nilai di luar opsi ditandai tidak valid.
- `Similarity` kosong dihitung otomatis dari judul (`bestMatch`) terhadap data yang sudah ada
  **dan** baris valid sebelumnya dalam file yang sama. Angka 0-100 (atau teks `45%`, `12,5`)
  dipakai apa adanya; sel pecahan Excel (mis. `45%` tersimpan `0,45`) dibaca sebagai 45%.
- `Total Honor` menerima angka atau teks rupiah (`3000000`, `3.000.000`, `Rp 3.000.000`).
- Hanya baris valid yang dikirim, satu per satu lewat aksi `create` (tidak ada bulk create di
  backend). Baris valid yang ditolak server dicatat sebagai gagal; baris tidak valid dilewati dan
  dilaporkan. Tidak ada rollback: baris yang sudah berhasil tetap tersimpan. Untuk mencoba ulang
  baris yang gagal, unggah file yang hanya berisi baris gagal (hapus baris yang sudah berhasil
  agar tidak dobel).
- Saat impor berjalan, tab dan input dikunci, progres ditampilkan (`Mengimpor x/y`), dan tab
  diminta konfirmasi bila akan ditutup (`beforeunload`). Bila pengguna berpindah menu di dalam
  aplikasi, proses tetap berjalan dan hasil akhirnya tetap muncul sebagai notifikasi.
- Tidak ada validasi duplikat judul di server: dua baris dengan judul sama di file yang sama
  tetap diimpor (similarity baris kedua akan 100% otomatis).
- Template tidak memakai dropdown validasi data Excel; nilai yang salah tetap ditolak saat
  pratinjau dengan pesan per baris.

## Daftar checklist (Administrasi)

Menu **Administrasi -> Daftar checklist** menyimpan checklist kelengkapan bahan ajar di sheet
baru **Checklist** (dibuat otomatis oleh Apps Script). Struktur lembar mengikuti
`Lembar Checklist.docx`:

- Judul: **Lembar Checklist Kelengkapan Buku Ajar, Modul Ajar, dan Diktat**.
- Identitas: Nama Mata Kuliah Terkait, Judul Buku Ajar/Modul Ajar/Diktat, Nama Penulis,
  Nama Reviewer Keilmuan, Nama Editor, Nama Editor Tata Letak.
- Tabel 24 butir dalam 3 bagian: **A. Sistematika** (11 butir), **B. Format Penyusunan**
  (6 butir), **C. Uraian Isi Bab** (7 butir), dengan kolom **Ada**, **Tidak Ada**, dan
  **Komentar**. Status tersimpan per butir: belum dicek, `ada`, atau `tidak`.

Alur dan aturan:

- **Buat checklist** -> pilih bahan ajar dari database. Hanya **Judul** yang terisi otomatis dari
  `JUDUL`; Nama Mata Kuliah Terkait diisi pengguna; keempat kolom nama sengaja **kosong** (tidak
  ada nama yang terpilih otomatis).
- **Nama Penulis, Nama Reviewer Keilmuan, Nama Editor, dan Nama Editor Tata Letak dipilih dari
  tim bahan ajar itu sendiri**, yaitu daftar orang pada kolom `TIM_PENYUSUN` record Bahan Ajar
  yang dipilih (dipisah koma/baris baru) — bukan gabungan tim dari seluruh bahan ajar. Setiap
  kolom boleh berisi **lebih dari satu orang**: buka **Pilih nama**, cari bila perlu, centang
  satu atau beberapa nama; nama terpilih tampil sebagai chip dan bisa dihapus. Orang yang sama
  boleh dipilih untuk peran berbeda. Jika `TIM_PENYUSUN` kosong, panel menampilkan petunjuk
  untuk melengkapi data Bahan Ajar.
- Checklist menyimpan salinan nama orang (seperti dokumen), jadi perubahan pada data Bahan Ajar
  setelahnya tidak menimpa checklist; saat mengedit, nama yang sudah tersimpan tetap tampil
  sebagai chip dan pilihan tetap dibatasi pada tim bahan ajar tersebut.
- Satu bahan ajar hanya boleh punya **satu checklist**. Di halaman pemilihan, bahan ajar yang
  sudah punya checklist menampilkan tombol **Lihat checklist**; server juga menolak duplikat
  `ID_BAHAN_AJAR` saat membuat checklist baru.
- Pada form, klik **Ada** atau **Tidak Ada** untuk menandai butir; klik pilihan yang sama untuk
  mengosongkan status. Komentar opsional (maks. 500 karakter per butir).
- Halaman detail menampilkan ringkasan progres (`x/24 diperiksa`, jumlah Ada/Tidak Ada/Belum),
  identitas (nama digabung dengan koma), dan tabel butir dengan tanda ✓. Pencarian daftar
  mencakup judul, mata kuliah, nama penulis/reviewer/editor/editor tata letak, jenis, dan prodi.
- Tombol **Simpan & Cetak** (di form buat maupun edit) menyimpan checklist ke Google Sheets lalu
  **langsung membuka jendela cetak** berisi lembar A4 sesuai template dan memanggil dialog cetak
  browser (pilih "Save as PDF" untuk menyimpan PDF). Bila pop-up diblokir browser, muncul toast
  dan tombol **Cetak / Simpan PDF** di halaman detail tetap bisa dipakai.
- **Hapus checklist** menghapus baris dari sheet `Checklist` secara permanen (tidak masuk Data
  Hapus) setelah dialog konfirmasi. Data Bahan Ajar utama tidak ikut terhapus.
- Sheet `Checklist` memiliki 11 kolom: `ID`, `ID_BAHAN_AJAR`, `MATA_KULIAH`, `JUDUL`,
  `NAMA_PENULIS`, `REVIEWER_KEILMUAN`, `EDITOR`, `EDITOR_TATA_LETAK`, `ITEMS` (JSON status +
  komentar tiap butir), `CREATED_AT`, `UPDATED_AT`. Empat kolom nama berisi **JSON array orang**,
  mis. `["Dr. Siti Rahma","Budi Santoso"]`; data lama berupa teks tetap terbaca (fallback).

## Daftar honor (Administrasi) dan referensi honor

Menu **Administrasi -> Daftar honor** menyimpan dokumen Daftar honor di sheet baru
**Honor** (dibuat otomatis oleh Apps Script, 8 kolom). Tarif awal per peran dan nama/NIP
pejabat penanda tangan disimpan terpisah di sheet **Referensi** dan diatur dari halaman
**Pengaturan -> Referensi honor**, sehingga konsisten lintas perangkat.

Alur dan aturan:

- **Buat daftar honor** -> pilih bahan ajar dari database. Satu bahan ajar boleh memiliki
  **lebih dari satu** dokumen daftar honor; badge "Sudah ada N daftar honor" hanya informasi.
- Identitas: Judul terisi dari judul bahan ajar (bisa diubah), **Tanggal** memakai date
  picker dan boleh back-date, serta **Uraian** setelah label `Daftar:` pada lembar cetak.
  Uraian bawaan mengikuti template dan bisa diubah pengguna (maks. 600 karakter).
- Penerima honor ditampilkan sebagai **tabel** satu baris per penerima dengan kolom `No`,
  `Nama`, `Peran`, `Jabatan`, `Golongan`, `NPWP / NIK`, `Jam`, `Tarif`, `Bank`, `No Rekening`,
  dan `Aksi` (hapus baris). **Nama** dipilih dari tim penyusun bahan ajar terpilih
  (`TIM_PENYUSUN`, tanpa prefill), **Peran** (Penulis, Reviewer Keilmuan, Editor, Editor Tata
  Letak) menentukan tarif awal dari referensi, lalu Jabatan, Golongan, NPWP/NIK, Jam, Tarif,
  Bank, dan No Rekening diisi bebas. Tarif di form boleh diubah manual tanpa mengubah
  referensi; baris bisa ditambah lewat tombol **Tambah penerima** dan dihapus lewat ikon
  tempat sampah. Tabel dapat digeser ke samping bila kolom terpotong (kolom aksi tetap
  terlihat) dan memakai lebar halaman lebih lebar dari form lain. Di bawah kolom Golongan dan
  Tarif tampil bantuan kecil Pot PPh per baris (mis. `Pot PPh 15% Rp 600.000`) dan jumlah
  dibayarkan per baris (mis. `Dibayarkan Rp 3.400.000`), serta `Tarif ref.` dari referensi
  peran.
- **Golongan** memakai daftar Pangkat/Golongan PNS dari Pengatur Muda / II/a sampai Pembina
  Utama / IV/e, ditambah Non PNS/Swasta/Umum (14 pilihan). Pilihan di form menampilkan kode
  dan nama pangkat (mis. `III/b - Penata Muda Tingkat I`), sedangkan di tabel detail dan
  kolom `GOL` lembar cetak hanya kode golongannya (mis. `IV/a`, `III/b`; Non PNS tetap
  `Non PNS/Swasta/Umum`).
- Perhitungan (dihitung ulang saat disimpan): **Jumlah Bruto = nilai Tarif** (Jam hanya
  informasi yang dicetak, tidak mengalikan tarif); **Pot PPh** = Golongan I/II 0%, Golongan III
  5%, Golongan IV 15%, Non PNS/Swasta/Umum 5%; **Jumlah Dibayarkan = Jumlah Bruto - Pot
  PPh**. Ringkasan penerima, bruto, PPh, dibayarkan, dan terbilang rupiah tampil di form,
  detail, dan daftar.
- Validasi form: Judul, Tanggal valid, Uraian, minimal satu penerima, serta tiap baris wajib
  Nama, Golongan, dan Tarif > 0. Error tampil di dekat field dan fokus pindah ke field tidak
  valid pertama.
- Tombol **Simpan & Cetak** (buat maupun edit) menyimpan ke Google Sheets lalu langsung
  membuka jendela cetak A4 landscape berisi kop 3 baris instansi, `Daftar:` + uraian,
  `Tanggal:`, tabel 12 kolom (`NO`, `NAMA`, `JABATAN`, `GOL`, `NPWP / NIK`, `Jam`, `Tarif`,
  `Jumlah Bruto`, `Pot PPh`, `Jumlah Dibayarkan`, `Bank`, `No Rekening`) dengan sub-header
  `(6) x (7)` dan `(8)- (9)` serta nomor kolom 1-12, baris `J U M L A H`, `Terbilang`, dan
  empat kolom tanda tangan (Bendahara Pengeluaran, Pejabat Pembuat Komitmen, Atasan Pembuat
  Daftar, Pembuat Daftar bertanggal kota Tangerang Selatan + tanggal daftar). Keterangan
  `Ditandatangani secara elektronik` hanya muncul di kolom Atasan Pembuat Daftar, tepat di
  atas nama Atasan tersebut dan rata kiri sejajar dengan jabatan/nama. Jendela cetak
  memanggil dialog cetak browser (pilih "Save as PDF" untuk menyimpan PDF).
- Halaman **detail** menampilkan ringkasan, tabel/kartu penerima, dan pejabat penanda tangan
  dari referensi, dengan tombol **Edit daftar honor**, **Cetak / Simpan PDF**, dan **Hapus**.
  Hapus daftar honor menghapus baris dari sheet `Honor` secara permanen setelah dialog
  konfirmasi (data Bahan Ajar tidak ikut terhapus).
- Sheet `Honor` memiliki kolom `ID`, `ID_BAHAN_AJAR`, `JUDUL`, `TANGGAL`, `URAIAN`, `ROWS`
  (JSON array objek baris: `id`, `nama`, `peran`, `jabatan`, `golongan`, `npwpNik`, `jam`,
  `tarif`, `bank`, `noRekening`), `CREATED_AT`, `UPDATED_AT`. Kolom `TANGGAL` dipaksa
  berformat teks agar tanggal ISO tidak berubah menjadi objek Date.
- Sheet `Referensi` memiliki kolom `KUNCI`, `NILAI`, `UPDATED_AT` dengan satu baris
  `KUNCI = HONOR` berisi JSON objek referensi: `tarifPenulis`, `tarifReviewer`,
  `tarifEditor`, `tarifEditorTataLetak`, serta pasangan `bendaharaNama`/`bendaharaNip`,
  `ppkNama`/`ppkNip`, `atasanNama`/`atasanNip`, `pembuatNama`/`pembuatNip`. Nilai bawaan tarif:
  Penulis 3.500.000, Reviewer Keilmuan 1.000.000, Editor 500.000, Editor Tata Letak 500.000;
  nama/NIP pejabat bawaan kosong dan tampil `-` di lembar cetak bila belum diisi.
- Panel **Referensi honor** di Pengaturan memvalidasi tarif berupa angka bulat >= 0 (menerima
  pemisah ribuan titik), menonaktifkan tombol Simpan bila belum ada perubahan/tidak valid,
  menyediakan **Tarif bawaan** dan **Batalkan perubahan**, serta **Muat ulang** dari server.

## Menjalankan

Butuh Node.js 20+ (disarankan versi LTS terbaru).

```bash
npm install
npm run dev        # server pengembangan di http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + build statis ke folder dist/
npm run preview    # pratinjau hasil build di http://localhost:4173
```

## Konfigurasi

Salin `.env.example` menjadi `.env` bila perlu mengubah nilai bawaan:

- `VITE_API_URL` - URL Web App Apps Script (wajib berakhiran `/exec`). Nilai bawaan sudah
  mengarah ke deployment aplikasi ini; URL tetap bisa diubah pengguna dari layar masuk
  (tombol "Alamat server" di layar masuk) atau halaman Pengaturan.
- `VITE_SIGNATURE_KEY` - **opsional dan tidak disarankan.** Semua `VITE_*` ikut ter-bundle ke
  JavaScript publik yang bisa dibaca siapa pun. Biarkan kosong dan bagikan Signature Key
  secara terpisah.

## Deploy ke GitHub Pages

1. `npm run build` -> folder `dist/`.
2. Publikasikan isi `dist/` (mis. workflow GitHub Actions `actions/deploy-pages`).
3. `vite.config.ts` memakai `base: "./"` sehingga aset relatif dan cocok untuk Pages proyek
   (`https://<user>.github.io/<repo>/`).
4. GitHub Pages hanya hosting statis: tidak ada rahasia server yang bisa disimpan di sana.
   Signature Key diisi pengguna di layar masuk dan disimpan di `localStorage` perangkat
   (opsi "Tetap masuk di perangkat ini", aktif secara bawaan) atau di `sessionStorage` bila
   opsi tersebut tidak dicentang.

## Backend Apps Script

- `appscript.txt` - salinan backend asli (17 kolom, tanpa `DELETED_AT`).
- `appscript-with-deleted-at.txt` - versi yang dipakai aplikasi ini. Perbedaannya:
  - Saat menghapus, baris disalin ke sheet `obselete` bersama kolom ke-18 `DELETED_AT`
    (waktu ISO 8601 UTC). Kolom header `DELETED_AT` ditambahkan otomatis di ujung kanan
    sheet arsip, termasuk untuk sheet arsip yang sudah ada.
  - `restoreData` menolak pemulihan bila ID yang sama sudah ada di sheet utama, dan hanya
    menyalin 17 kolom utama (kolom `DELETED_AT` tidak ikut kembali).
  - `readObsoleteData` membaca header sheet arsip apa adanya sehingga `DELETED_AT` ikut
    terkirim ke aplikasi.
  - `updateData` menulis riwayat perubahan **sangat detail**: setiap kolom yang berubah dicatat
    satu baris `Nama kolom: nilai lama → nilai baru` (judul, jenis, prodi, similarity, progress
    penulisan, ND ke KEU, persentase penyelesaian, sudah terbit, total honor, tim eksternal BPPK,
    tim penyusun, catatan). Perubahan `DAFTAR_SK` dirinci per entri: `SK <tahun>: tautan lama → tautan baru`,
    `SK ditambahkan: SK <tahun> - <tautan>`, atau `SK dihapus: ...`. Bila tidak ada kolom berubah,
    ditulis `Data diperbarui (tidak ada kolom yang berubah)`.
  - Dukungan menu Administrasi - Daftar checklist: sheet `Checklist` dibuat otomatis (11 kolom),
    aksi GET `readChecklists` dan aksi POST `createChecklist`, `updateChecklist`,
    `deleteChecklist`. Tanda tangan mengikuti pola `aksi|timestamp|nonce[|id][|recordJSON]`.
    `createChecklist` menolak bila `ID_BAHAN_AJAR` sudah punya checklist. Kolom nama pada
    checklist disimpan sebagai JSON array orang.
  - Dukungan menu Administrasi - Daftar honor dan Referensi honor: sheet `Honor` (8 kolom)
    dan `Referensi` (3 kolom) dibuat otomatis, aksi GET `readHonors`, `readHonorReference`,
    aksi POST `createHonor`, `updateHonor`, `deleteHonor`, `saveHonorReference` dengan pola
    tanda tangan yang sama. Satu bahan ajar boleh punya lebih dari satu daftar honor.
    `getHonorSheet()` memaksa format teks kolom `TANGGAL` dan `getReferenceSheet()` memaksa
    format teks kolom `KUNCI:NILAI`; nilai `TANGGAL` berupa objek Date lama dinormalkan ke
    `yyyy-MM-dd` memakai zona waktu script. `readHonorReference` mengembalikan `{}` bila baris
    `HONOR` belum ada/rusak sehingga aplikasi memakai nilai bawaan.

### Langkah memasang `appscript-with-deleted-at.txt`

1. Buka spreadsheet -> **Extensions -> Apps Script**.
2. Ganti seluruh isi editor dengan isi `appscript-with-deleted-at.txt`, lalu simpan.
3. Pastikan **Project Settings -> Script Properties** berisi `SIGNATURE_KEY` dengan nilai
   yang sama seperti yang dimasukkan pengguna di aplikasi.
4. **Deploy -> Manage deployments ->** pilih deployment Web App yang ada -> ikon pensil
   (**Edit**) -> **Version: New version** -> **Deploy**. Memperbarui deployment yang sama
   membuat URL `/exec` tidak berubah. (Kalau membuat deployment baru, URL berubah dan perlu
   dimasukkan ulang di Pengaturan.)
5. Uji: hapus satu data dari aplikasi, buka **Data Hapus** (tanggal hapus harus terisi), lalu
   pulihkan. Coba juga memulihkan baris arsip yang ID-nya masih ada di sheet utama - server
   harus menolak dan aplikasi menampilkan pesan penolakan.
6. Uji menu **Administrasi -> Daftar checklist**: pilih bahan ajar yang `TIM_PENYUSUN`-nya
   berisi beberapa orang, buat checklist, buka **Pilih nama** (pilihan harus hanya dari tim
   bahan ajar itu), centang beberapa nama untuk Penulis/Reviewer/Editor/Editor Tata Letak, isi
   beberapa butir, lalu klik **Simpan & Cetak** (data tersimpan dan jendela cetak terbuka
   otomatis). Bila tab menampilkan pesan "Aksi tidak dikenali oleh server Apps Script", berarti
   deployment masih versi lama - ulangi langkah 2 dan 4.

> Backend yang sudah terpasang sebelumnya **belum** memiliki aksi checklist, daftar honor,
> maupun referensi honor. Tanpa menerapkan ulang `appscript-with-deleted-at.txt`, tab
> Daftar checklist dan Daftar honor akan menampilkan pesan untuk memperbarui backend; menu
> lain tetap berjalan seperti biasa. Sheet `Daftar Nama` dari versi percobaan sebelumnya
> tidak dipakai lagi dan boleh dihapus manual. Setelah memperbarui backend, uji juga
> **Pengaturan -> Referensi honor** (isi tarif & pejabat, simpan) lalu buat satu daftar honor
> dan cetak.

## Keamanan dan batasan yang perlu diketahui

- Tanda tangan dihitung dari `aksi|timestamp|nonce[|id][|recordJSON]` dengan
  `SIGNATURE_KEY`. Server menolak selisih jam lebih dari 60 detik dan nonce yang dipakai ulang
  (cache 120 detik) - jam perangkat pengguna harus akurat.
- Body POST dikirim sebagai `text/plain` dengan `record` berupa string JSON agar HMAC cocok
  dan tidak memicu preflight CORS.
- Kunci disimpan di penyimpanan browser tanpa enkripsi tambahan. Di perangkat bersama,
  jangan centang "Simpan Signature Key di perangkat ini" dan gunakan tombol **Keluar**.
- Apps Script/Google Sheets tidak mendukung penguncian baris: bila dua perangkat menyimpan
  bersamaan, perubahan terakhir yang menang. Muat ulang data sebelum mengedit dari perangkat
  lain.
- Backend memakai fallback `|| barisLama`, sehingga teks kosong atau angka `0` pada beberapa
  kolom Bahan Ajar tidak dapat mengosongkan nilai lama lewat edit. Aplikasi tidak menjanjikan
  pengosongan field tersebut. (Sheet `Checklist` memakai aturan berbeda: string kosong yang
  dikirim saat edit tetap disimpan, sehingga isian checklist bisa dikosongkan.)
- Tidak ada aksi hapus permanen, pulihkan massal, pencarian, atau paginasi di server untuk
  Bahan Ajar; semua pencarian/pengurutan/paginasi dilakukan di browser setelah `readAll`,
  `readObsolete`, `readChecklists`, dan `readHonors`. Hapus checklist dan hapus daftar honor
  bersifat permanen di sheet masing-masing.
- Perubahan tarif/pejabat di **Referensi honor** tidak mengubah daftar honor yang sudah
  tersimpan (tarif tercatat per baris di sheet `Honor`), tetapi nama/NIP pejabat penanda
  tangan dibaca dari referensi saat mencetak dan menampilkan detail. Isi nama/NIP pejabat
  sebelum mencetak dokumen resmi.
- Kuota dan rate limit Google Apps Script tetap berlaku untuk setiap request. Impor 100 baris
  berarti 100 request `create` berurutan; batas harian Apps Script tetap berlaku dan setiap
  request yang gagal tidak diulang otomatis.
- Ikon memakai Google Fonts **Material Symbols Outlined** dan teks memakai **Inter**, jadi
  perangkat membutuhkan akses ke `fonts.googleapis.com` (atau pakai font sistem bila
  diblokir).
- Impor Excel memakai pustaka open source `read-excel-file` (MIT) dan `write-excel-file` (MIT)
  yang dimuat terpisah lewat dynamic import, sehingga tidak memperberat muatan awal aplikasi.

## Struktur singkat

```
src/
  App.tsx                     sesi (checking/login/ready) + RecordsProvider
  components/layout/          AppShell (sidebar, header, subpage detail/edit, konfirmasi)
  components/ui/              ikon (Material Symbols), tombol, badge, form, overlay, paginasi, dll.
  features/auth/              LoginPage
  features/records/           RecordsView, RecordDetail (halaman penuh), RecordForm (halaman penuh)
  features/add/               AddView (tab Isi manual + Impor Excel)
  features/archive/           ArchiveView (Data Hapus)
  features/monitoring/        MonitoringView (daftar dokumen per judul + detail),
                              MonitoringDetail (ND, SK semua tahun, checklist, persekot, honor)
  features/admin/             AdminView (tab Daftar checklist + Daftar honor, Persekot Segera),
                              ChecklistList, ChecklistPick, ChecklistForm, ChecklistDetail,
                              HonorList, HonorPick, HonorForm, HonorDetail,
                              PeoplePicker (multi-pilih nama dari tim bahan ajar)
  features/settings/          SettingsView (koneksi, Referensi honor, sinkron, tema, reset),
                              HonorReferencePanel
  lib/                        api (HMAC), storage, normalize, format, theme, toast, status, similarity,
                              excel-schema, excel-import, excel-template,
                              monitoring (agregasi dokumen per judul untuk menu Monitoring),
                              checklist (template 24 butir + normalisasi), checklist-print (lembar cetak),
                              honor (perhitungan PPh, golongan, referensi, terbilang),
                              honor-print (lembar cetak A4 landscape),
                              names (parse/format nama tim bahan ajar)
  store/records-store.tsx     state data + aksi create/update/remove/restore/refresh
  store/checklist-store.tsx   state checklist + aksi refresh/create/update/remove
  store/honor-store.tsx       state daftar honor + referensi honor beserta aksi CRUD/simpan
```
