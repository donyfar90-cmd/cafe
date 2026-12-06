# KasirKu Cafe — Server Wi-Fi Lokal

Versi ini menyiapkan APK Owner sebagai server web lokal pada port **8080**. Tablet Owner menyajikan website Customer langsung dari APK; Customer tidak perlu memasang APK terpisah.

## Cara kerja
1. Pasang dan buka APK Owner pada tablet. Biarkan aplikasi tetap terbuka selama kafe menerima pesanan.
2. Sambungkan tablet Owner ke router Wi-Fi atau aktifkan hotspot tablet.
3. Sambungkan semua HP Customer ke jaringan Wi-Fi yang sama. Pastikan fitur **AP/client isolation** pada router tidak memblokir komunikasi antarperangkat.
4. Di APK Owner buka **Atur IP & Link QR Customer**. IP Wi-Fi tablet dideteksi otomatis bila Android melaporkan antarmuka Wi-Fi.
5. Tampilkan/cetak QR masing-masing meja. Customer scan QR untuk membuka `http://IP-TABLET:8080/customer.html?meja=Meja%2001`.
6. Menu dan pesanan berjalan melalui jaringan lokal. Server menyimpan menu dan pesanan pada SharedPreferences tablet.

## Build APK Owner
Workflow GitHub Actions **Build KasirKu Cafe POS, Kasir & Web Server APK** membangun APK Owner. Jalankan workflow `build-owner-apk.yml` melalui tab Actions atau push perubahan pada branch `main`. Artefak hasil build bernama `KasirKu-Cafe-Admin-APK`.

## Catatan jaringan
- HP Customer dan tablet Owner harus berada di subnet/Wi-Fi yang sama. QR Code hanya membuka halaman; QR tidak menyambungkan HP ke Wi-Fi secara otomatis.
- Komunikasi menu/pesanan lokal tidak membutuhkan internet. Internet hanya diperlukan untuk fitur eksternal seperti WhatsApp.
- Jika IP terdeteksi salah, isi IP IPv4 Wi-Fi tablet secara manual di pengaturan QR (tanpa `http://` dan tanpa `:8080`); port `8080` ditambahkan otomatis.
- Jika QR tidak tampil di APK Owner, pastikan server lokal aktif dan buka ulang tab QR. Endpoint gambar QR diambil dari `http://127.0.0.1:8080/api/qr`.
- Jika sinkron menu gagal, lihat indikator server di Owner. Menu akan dicoba ulang tiga kali; pastikan port `8080` tidak dipakai aplikasi lain.
- Hindari Wi-Fi tamu atau router dengan client isolation.
- Server lokal aktif selama proses APK Owner berjalan; jangan paksa berhenti aplikasi.
