# Techno Fit

Marketplace streetwear dan brand lokal, Semarang. Bisa dibuka di browser dan diinstal di Android, iPhone, MacBook, dan Windows.

Tampilan aplikasi ada di GitHub Pages. Akun, produk, pesanan, dan gambar disimpan di Supabase, jadi datanya sama di semua perangkat.

## Memasang (sekitar 20 menit, cukup sekali)

### 1. Siapkan database di Supabase

1. Buka [supabase.com](https://supabase.com), daftar gratis, lalu tekan **New project**. Pilih region **Southeast Asia (Singapore)** dan simpan sandi databasenya.
2. Buka **SQL Editor**, buat query baru, tempel seluruh isi `database/skema.sql`, lalu tekan **Run**. Jika muncul peringatan, lanjutkan. Hasilnya harus "Database Techno Fit siap."
3. Buka **Authentication**, lalu halaman **Sign In / Providers**. Di bagian **User Signups** paling atas (bukan di dalam panel Email), matikan **Confirm email**, lalu simpan. Email bawaan Supabase dibatasi, sehingga pelanggan tidak bisa mendaftar jika pilihan ini menyala.
4. Tekan **Connect** di bagian atas. Catat **Project URL** dan **Publishable key** (diawali `sb_publishable_`).

### 2. Isi konfig.js

Buka `konfig.js` dengan Notepad, tempel dua nilai tadi di antara tanda kutip, lalu simpan.

Dua nilai itu memang boleh terlihat orang lain. Yang **tidak boleh** ditaruh di GitHub adalah *secret key*, *service_role*, dan sandi database.

### 3. Unggah ke GitHub

1. Masuk ke [github.com](https://github.com), tekan **New repository**, beri nama `technofit`, pilih **Public**, lalu buat.
2. Tekan **uploading an existing file**. Seret semua **isi** folder `technofit-web` (bukan foldernya), lalu tekan **Commit changes**. File `index.html` harus terlihat langsung di halaman depan repository.
3. Buka **Settings > Pages**. Di **Source** pilih **Deploy from a branch**, pilih branch **main** dan folder **/ (root)**, lalu **Save**.
4. Tunggu beberapa menit. Alamatnya `https://NAMA-AKUN.github.io/technofit/`.

### 4. Jadikan akun Anda admin

1. Buka alamat tadi, lalu buat akun pertama.
2. Beranda menampilkan satu perintah. Salin, lalu jalankan di **SQL Editor** Supabase. Toko resmi dan 6 produk awal ikut dibuat.
3. Muat ulang, lalu isi rekening dan nomor WhatsApp di **Admin > Pengaturan**. Pembeli baru bisa memesan setelah rekening terisi.

## Menginstal di perangkat

Buka alamat aplikasi, lalu tekan **Instal aplikasi** di beranda. Petunjuknya menyesuaikan perangkat:

| Perangkat | Cara |
| --- | --- |
| Android | Chrome, tekan **Instal sekarang** |
| iPhone | Safari, **Bagikan > Tambah ke Layar Utama** |
| MacBook | Safari, **File > Tambahkan ke Dock** (macOS Sonoma atau lebih baru), atau Chrome |
| Windows | Chrome atau Edge, tekan **Instal sekarang** |

## Yang perlu diketahui

- **Aturan GitHub Pages.** GitHub [melarang](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) Pages dipakai sebagai hosting gratis untuk toko online, dan tidak menyarankannya untuk mengirim sandi. Pakai untuk tugas dan demo. Sebelum berjualan sungguhan, pindahkan file yang sama ke hosting statis yang mengizinkan toko online.
- **Database gratis bisa berhenti sementara.** Supabase [menjeda proyek gratis](https://supabase.com/docs/guides/platform/free-project-pausing) yang hampir tidak dipakai selama 7 hari. Buka dashboard, lalu tekan **Resume project**. Periksa sehari sebelum presentasi.
- **Data versi XAMPP tidak ikut pindah.** Akun dan pesanannya mulai dari kosong.
- Tanpa internet, aplikasi tetap terbuka tetapi hanya menampilkan pesan belum tersambung.
- Pembayaran dicek manual oleh admin, pencairan dan pengembalian dana ditransfer manual, dan resi diketik penjual.
- Lupa sandi: admin membuat sandi baru di **Admin > Pengguna**. Jangan lupakan sandi akun admin.
- Gambar, bahan, ukuran, stok 6 produk awal, dan ongkir adalah contoh. Ganti sebelum menerima pembeli.

## Isi folder

| Bagian | Isi |
| --- | --- |
| `index.html`, `css/`, `js/` | Tampilan dan interaksi |
| `manifest.webmanifest`, `sw.js` | Fungsi instal dan layar saat tidak ada internet |
| `konfig.js` | Alamat database |
| `database/skema.sql` | Tabel, aturan toko, dan pembatasan akses |

Keamanan: browser tidak bisa membaca atau mengubah tabel secara langsung. Semua permintaan lewat fungsi di `skema.sql`, yang memeriksa dulu siapa pemanggilnya. Bukti transfer dan foto retur hanya bisa dibuka pemiliknya dan admin, serta penjual untuk retur barangnya.

Memakai [supabase-js](https://github.com/supabase/supabase-js) (MIT) dan font Plus Jakarta Sans (lisensinya di `font/`).
