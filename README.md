# KasirKu Minimart

Aplikasi kasir POS (Point of Sale), manajemen stok, dan katalog belanja minimarket berbasis web & Android (Capacitor).

## Fitur Utama
- **Mode Kasir POS (`index.html`)**:
  - Pencarian barang cepat & dukungan input/scan **Barcode / SKU** (tekan Enter langsung masuk keranjang).
  - Filter kategori minimart (`Sembako`, `Minuman`, `Makanan Ringan`, `Kebutuhan Rumah`, `Lainnya`).
  - Perhitungan diskon, pilihan metode bayar (**Tunai**, **QRIS**, **Transfer**), tombol nominal cepat, dan hitung **kembalian otomatis**.
  - **Cetak Struk** thermal/browser dan kirim struk belanja langsung ke **WhatsApp** pelanggan.
  - Pengurangan stok otomatis setiap kali transaksi selesai.
- **Mode Admin & Gudang (PIN default `1234`)**:
  - Kelola master barang (barcode, kategori, satuan, harga modal, harga jual, stok, aktif/nonaktif).
  - Tombol `+Stok` cepat untuk restok barang masuk.
  - Laporan transaksi harian, **omzet**, **estimasi laba kotor**, dan peringatan **stok menipis**.
  - Backup & restore data ke file JSON.
- **Mode Dual-App (`www_owner/` & `www_customer/`)**:
  - Aplikasi terpisah untuk Pemilik dan Pelanggan dengan sinkronisasi kode katalog & pesanan WhatsApp.

## Cara Menjalankan
Buka file `index.html` langsung di browser HP/PC, atau unggah ke GitHub Pages / build menjadi APK Android melalui GitHub Actions.
