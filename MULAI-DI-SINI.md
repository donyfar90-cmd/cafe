# Cafe-main: perbaikan QR meja dan foto menu

Ini ZIP **kode sumber untuk build APK Owner**, bukan APK siap instal. Paket ini dibuat dari salinan ZIP perbaikan IP dan foto yang Anda kirim. ZIP asli dan repositori GitHub Anda tidak diubah. Versi GitHub lain yang menambahkan fitur online bukan dasar ZIP lokal ini.

## Apa yang diperbaiki
- QR meja membuka **katalog Web Customer** seperti versi sebelumnya, bukan dashboard Owner. Halaman mengambil menu dari tablet Owner dan meneruskan nomor meja dari QR.
- Di APK Owner, buka **Kelola Menu Kafe**. Saat menambah menu, pilih **Foto Menu**. Untuk menu yang sudah ada, gunakan **Ganti/tambah foto** atau **Hapus foto**. Foto diperkecil otomatis dan perubahan disinkronkan ke Web Customer. Jika pengiriman awal gagal, Owner mencoba lagi selama aplikasi terbuka.
- QR dibuat oleh server lokal di APK. Jika gambar QR gagal dimuat, layar memberi tahu Anda, bukan menampilkan gambar yang terlihat seperti QR tetapi tidak bisa dipindai.

## Build dan cek di perangkat
1. Ekstrak ZIP ke folder terpisah. Jika menggunakan GitHub Actions, jalankan **Build KasirKu Cafe POS, Kasir & Web Server APK** dari salinan proyek. Artefak Owner bernama **KasirKu-Cafe-Admin-APK**. Tidak perlu menyalakan GitHub Pages untuk pemesanan lewat Wi-Fi. Workflow Pages terpisah; error Pages bukan hasil build APK Owner.
2. Uji di tablet cadangan bila ada. Jika Android menolak pemasangan di atas APK lama, jangan hapus aplikasi lama atau datanya. Build debug dari lingkungan berbeda bisa memakai kunci penandatanganan berbeda.
3. Jalankan APK Owner. Sambungkan tablet dan HP Customer ke router atau hotspot yang sama. Di Owner, buka **Atur IP & Link QR Customer**, lalu pindai QR meja baru dari HP. Jika deteksi IP tidak berhasil, masukkan IPv4 Wi-Fi tablet; port 8080 ditambahkan bila tidak diisi.
4. Pastikan browser menampilkan **menu, foto, keranjang, dan nomor meja**, tanpa tab Owner. Tambah, ganti, lalu hapus satu foto. Lihat perubahannya di HP. Kirim satu pesanan uji dan pastikan masuk ke **Pesanan Meja** di Owner/Kasir.
5. Biarkan APK Owner aktif. Bila HP tidak bisa membuka alamat lokal, periksa apakah jaringan tamu memisahkan perangkat (**client isolation**) atau IP tablet berubah. Jangan meneruskan port 8080 ke internet.

Customer **tidak perlu memasang APK**. Dua workflow build APK dari arsip lama tetap disertakan. Pengujian HP dan tablet fisik masih diperlukan.

## Yang sudah diverifikasi
QR dari server Java berhasil dibaca dan membuka rute Customer. Pada uji browser lokal, Owner berhasil tambah, ganti, dan hapus foto, percobaan ulang sinkronisasi berhasil, pesanan uji muncul di Owner, dan status selesai terlihat di Customer. Uji ini menggunakan data fiktif dan bukan instalasi pada perangkat fisik.
