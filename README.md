# WhatsApp Number Validator

Aplikasi untuk mengecek validitas nomor WhatsApp. Aplikasi ini terdiri dari backend (Node.js/Express) dan frontend (React).

## Fitur

- Validasi format nomor telepon
- Dukungan untuk berbagai kode negara
- Tampilan responsif yang mudah digunakan
- Menampilkan informasi detail nomor yang divalidasi

## Cara Menjalankan Aplikasi

### Prasyarat
- Node.js (versi 14 atau lebih baru)
- npm (biasanya sudah termasuk dengan Node.js)

### Backend

1. Buka terminal dan masuk ke direktori backend:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Jalankan server backend:
   ```bash
   npm start
   ```

   Server akan berjalan di http://localhost:5000

### Frontend

1. Buka terminal baru dan masuk ke direktori frontend:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Jalankan aplikasi React:
   ```bash
   npm start
   ```

   Aplikasi akan terbuka otomatis di browser di http://localhost:3000

## Penggunaan

1. Pilih kode negara dari dropdown (default: Indonesia)
2. Masukkan nomor telepon yang ingin divalidasi (tanpa kode negara)
3. Klik tombol "Validate Number"
4. Hasil validasi akan ditampilkan di bawah form

## Catatan

Aplikasi ini melakukan validasi format nomor telepon dan tidak dapat memverifikasi apakah nomor tersebut benar-benar terdaftar di WhatsApp. Untuk verifikasi yang lebih akurat, Anda memerlukan akses ke WhatsApp Business API.

## Teknologi yang Digunakan

- Backend: Node.js, Express, CORS
- Frontend: React, Axios
- Styling: CSS3 dengan variabel CSS
