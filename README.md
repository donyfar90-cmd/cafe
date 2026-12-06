# Kafe Nusantara - Self-Order Web & Sinkronisasi Kasir LAN (:8080)

## Kenapa di GitHub Pages (`*.github.io`) Belum Sinkron ke LAN `:8080`?
1. **Mixed Content (HTTPS → HTTP):** Halaman `https://...github.io` memakai protokol **HTTPS**, sedangkan server lokal di HP Kasir (`:8080`) memakai **HTTP** (`http://192.168.x.x:8080`). Browser Android memblokir request dari situs HTTPS ke IP lokal HTTP.
2. **Solusi:** Jalankan server lokal di HP Kasir (baik via aplikasi Kasir `:8080` maupun `python server_lan.py` di Termux), lalu arahkan QR Meja langsung ke alamat IP Wi-Fi Kasir:
   `http://192.168.x.x:8080/index.html?meja=01&server=http://192.168.x.x:8080`

## Isi Paket ZIP
- `index.html` — Web Self-Order Pelanggan (semua tombol kategori, pencarian, pilih meja, `+ Pilih`, stepper `− / +`, catatan per menu, cek koneksi server IP, status pesanan, dan kirim ulang otomatis sudah aktif penuh).
- `kasir.html` — Tampilan Kasir / Owner yang otomatis menerima pesanan dari endpoint `/api/orders` & sinkronisasi lokal.
- `server_lan.py` — Server HTTP ringan port `8080` dengan dukungan CORS penuh (`0.0.0.0:8080`) untuk dijalankan di Termux / PC.
