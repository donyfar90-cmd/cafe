# KasirKu Cafe POS & Self-Order QR Meja

Sistem kasir kafe modern dengan **pengaturan Logo & Nama Kafe dinamis**, **Web Lokal QR Meja** untuk self-order pelanggan langsung dari HP tanpa instal aplikasi, serta **Aplikasi Kasir/Admin** yang otomatis menerima pesanan dan mencetak nota.

## Alur Kerja Pemesanan Meja
1. **Buka Aplikasi Admin/Kasir (`kasirku-cafe-admin.apk`)**:
   - Aplikasi otomatis menjalankan server web lokal di port `8080` pada jaringan Wi-Fi kafe.
   - Atur **Logo Kafe (upload gambar)**, **Nama Kafe**, **Alamat**, dan **Footer Nota** di tab **Logo & Nama Kafe**.
   - Kelola daftar menu kategori **Kopi**, **Non-Kopi**, **Makanan**, dan **Snack** di tab **Kelola Menu Kafe**.
2. **Cetak / Tampilkan QR Meja**:
   - Buka tab **QR Meja & Web Lokal**, masukkan IP Wi-Fi HP Kasir (contoh: `192.168.1.10`), lalu simpan.
   - Kartu QR untuk tiap meja (`Meja 01`, `Meja 02`, dst.) otomatis dibuat dengan URL lokal `http://192.168.1.10:8080/meja/1?meja=Meja%2001`.
3. **Pelanggan Scan QR di Meja**:
   - Pelanggan terhubung ke Wi-Fi kafe, scan QR di meja menggunakan kamera HP.
   - Browser langsung membuka halaman menu kafe sesuai logo, nama kafe, dan nomor meja yang discan.
   - Pelanggan memilih menu (bisa tambah catatan seperti *Less Sugar / Extra Ice*), lalu klik **Kirim Pesanan ke Kasir Sekarang**.
4. **Admin Antar & Serahkan Nota**:
   - Pesanan langsung muncul di tab **Pesanan Meja** pada HP Kasir/Admin.
   - Admin tinggal menyiapkan pesanan, klik **Antar & Serahkan Nota** untuk mengubah status menjadi *Sedang Diantar* sekaligus menampilkan/mencetak nota pesanan.
