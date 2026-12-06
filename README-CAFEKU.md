# CafeKu — Kasir Cafe + Pemesanan QR (Wi-Fi lokal)

Versi ini dikembangkan dari proyek KasirKu MiniMart yang Anda unggah. Tidak memakai Firebase dan tidak membutuhkan internet untuk transaksi lokal.

## Isi
- `cafe-server/`: server lokal Node.js, API, penyimpanan JSON lokal, halaman admin dan halaman pelanggan.
- `www_owner/`: tampilan kasir untuk dibungkus menjadi APK Android.
- `.github/workflows/build-cafeku-apk.yml`: workflow build APK tanpa keystore.
- Menu contoh makanan/minuman dapat diedit. Identitas cafe, alamat, nomor telepon dan logo (URL) dapat diubah.
- QR meja mengarah ke halaman pemesanan pelanggan. Pesanan muncul di admin dan diperbarui otomatis setiap 3 detik.
- Status pesanan: Baru, Diproses, Siap Diantar, Selesai, Dibatalkan.

## Menjalankan server di PC
1. Instal Node.js versi 20 atau lebih baru.
2. Ekstrak ZIP, buka folder proyek.
3. Buka terminal di folder proyek, jalankan `npm install`.
4. Jalankan `npm run server`.
5. Cari alamat IP lokal PC (contoh `192.168.1.10`) dan pastikan firewall mengizinkan port 8080.
6. Buka `http://IP-PC:8080/admin` di HP kasir.
7. Buat QR meja dari halaman admin. Cetak QR dan letakkan di meja.
8. Pelanggan tersambung ke Wi-Fi yang sama lalu scan QR; halaman menu terbuka di browser.

## Menjalankan server di Android (Termux)
1. Instal Termux dari sumber resminya (F-Droid/GitHub).
2. Buka Termux, jalankan:
   `pkg update && pkg install nodejs-lts unzip`
3. Salin ZIP proyek ke folder yang dapat dibaca Termux, ekstrak, masuk ke folder proyek.
4. Jalankan `npm install`, lalu `npm run server`.
5. Cari alamat IP Wi-Fi Android melalui detail jaringan Wi-Fi. Pelanggan membuka `http://IP-ANDROID:8080`.
6. Jangan tutup Termux; izinkan notifikasi dan pengecualian optimasi baterai bila tersedia. Android dapat menghentikan proses server saat aplikasi ditutup/HP tidur, jadi untuk operasional cafe yang stabil lebih disarankan PC mini/Raspberry Pi yang selalu menyala.

## Build APK kasir lewat GitHub dari HP
1. Upload seluruh isi folder `kasirku-minimart-main` ke repository GitHub (jangan upload folder pembungkus terluar).
2. Buka tab **Actions**.
3. Pilih **Build CafeKu Kasir APK** lalu tekan **Run workflow**.
4. Setelah selesai, buka hasil workflow dan unduh artifact **CafeKu-Kasir-APK**.
5. Instal APK. Di menu Koneksi Server Cafe masukkan alamat server, contoh `http://192.168.1.10:8080`, lalu sambungkan.

## Catatan penting
- Server hanya satu: semua perangkat harus memakai jaringan Wi-Fi/LAN yang sama.
- QR mengandung alamat IP server. Jika IP server berubah, QR meja perlu dibuat ulang.
- Data pesanan dan menu disimpan pada `cafe-server/data/cafeku.json`. Cadangkan file ini berkala.
- Server ini untuk jaringan lokal cafe yang dipercaya. Jangan membuka port server ke internet publik tanpa autentikasi, HTTPS, dan pengamanan tambahan.
- Tidak menggunakan Firebase. Namun harus ada satu perangkat yang selalu menjalankan server.
- Build APK perlu koneksi internet di GitHub Actions; penggunaan aplikasi dan pemesanan lokal setelah server berjalan tidak perlu internet.
