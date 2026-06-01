# Kalkulator Perencanaan Pensiun Indonesia

Aplikasi web perencanaan pensiun yang dirancang khusus untuk warga Indonesia, berdasarkan metodologi [Gummy-Stuff Retirement Planning](https://www.financialwisdomforum.org/gummy-stuff/retirement.htm) dari Financial Wisdom Forum.

## Fitur

### 1. Kalkulator Akumulasi Kekayaan
- Hitung total portofolio pensiun berdasarkan tingkat tabungan, pertumbuhan gaji, dan imbal hasil investasi
- Hitung balik: cari persentase tabungan yang dibutuhkan untuk target portofolio
- Mendukung saldo investasi yang sudah ada

### 2. Rencana Penarikan
- Tentukan berapa tahun portofolio akan bertahan dengan tingkat penarikan tertentu
- Periksa apakah strategi penarikan berkelanjutan selamanya
- Hitung tingkat penarikan aman untuk jangka waktu tertentu

### 3. Simulasi Monte Carlo
- Jalankan 1.000-10.000 skenario pasar acak
- Dapatkan probabilitas keberhasilan (portofolio bertahan hingga jangka waktu target)
- Lihat median, persentil ke-10, persentil ke-90, dan skenario terbaik/terburuk

### 4. Instrumen Pensiun Indonesia
- **Kalkulator BPJS Ketenagakerjaan** — Hitung iuran JHT dan JP, proyeksi saldo saat pensiun
- **Estimasi PPh 21** — Kalkulator pajak penghasilan sederhana dengan PTKP dan lapisan tarif UU HPP
- **Kalkulator Pajak Deposito** — Hitung pajak final 20% dari bunga deposito
- **Perbandingan Alokasi Investasi** — Bandingkan 6 profil portofolio Indonesia (Konservatif hingga Agresif)

### 5. Proyeksi Tahunan
- Grafik visual yang menunjukkan fase akumulasi dan penarikan
- Lacak saldo portofolio, kontribusi, dan penarikan dari tahun ke tahun

## Mulai Cepat

### Opsi 1: Docker (Direkomendasikan)

```bash
docker-compose up -d
```

Buka [http://localhost:3000](http://localhost:3000)

### Opsi 2: Node.js

```bash
npm start
```

Buka [http://localhost:3000](http://localhost:3000)

### Opsi 3: Browser Langsung

Cukup buka `public/index.html` di browser Anda. Semua perhitungan berjalan di sisi klien.

## Contoh Perhitungan

| Skenario | Input | Hasil |
|----------|-------|-------|
| Akumulasi Kekayaan | Gaji Rp 120jt/thn, tabungan 10%, kenaikan gaji 5%, return 9%, 30 tahun | ~Rp 5,3 Miliar |
| Durasi Penarikan | Penarikan 40% gaji akhir, inflasi 3,5% | ~25 tahun |
| Simulasi Monte Carlo | Rp 2M, penarikan 4%, return 7%, 25 tahun | ~85% keberhasilan |

## Model Matematika

### Akumulasi Kekayaan
```
Saldo Akhir = fA(y^n - x^n) / (y - x)
```
Dimana f = tingkat tabungan, A = gaji awal, x = 1 + pertumbuhan gaji, y = 1 + return, n = tahun

### Penyesuaian Saldo yang Sudah Ada
```
f* = f + K(y-x) / (1 - (x/y)^n)
```
Dimana K = kekayaan yang ada / gaji awal

### Durasi Penarikan
Menggunakan logaritma untuk menghitung tahun hingga portofolio habis dengan penarikan yang disesuaikan inflasi.

### Monte Carlo
Transformasi Box-Muller untuk distribusi normal return acak, mensimulasikan ribuan jalur pasar yang mungkin.

## Struktur Proyek

```
retirement/
├── PRD.md                    # Dokumen persyaratan produk
├── README.md                 # File ini
├── package.json              # Konfigurasi package Node.js
├── server.js                 # Server file statis sederhana
├── Dockerfile                # Definisi container Docker
├── docker-compose.yml        # Konfigurasi Docker Compose
├── .dockerignore             # Pengecualian build Docker
├── src/
│   ├── calculator.js         # Mesin kalkulator inti
│   └── calculator.test.js    # Validasi test
└── public/
    ├── index.html            # UI aplikasi utama
    ├── styles.css            # Gaya aplikasi
    ├── app.js                # Logika aplikasi frontend
    └── calculator.js         # Mesin kalkulator (versi browser)
```

## API (Mesin Kalkulator)

Mesin kalkulator dapat digunakan sebagai modul Node.js:

```javascript
const {
  calculateWealthAccumulation,
  calculateRequiredSavingsRate,
  calculateWithdrawalDuration,
  calculateSafeWithdrawalRate,
  runMonteCarloSimulation,
  compareAllocations,
  calculateBPJSKetenagakerjaan,
  calculatePPh21,
  calculateDepositTax
} = require('./src/calculator');

// Contoh: Hitung akumulasi kekayaan
const result = calculateWealthAccumulation({
  startingSalary: 120000000,
  savingsRate: 10,
  wageGrowthRate: 5,
  investmentReturnRate: 9,
  years: 30
});
console.log(result.finalBalance);

// Contoh: Hitung BPJS
const bpjs = calculateBPJSKetenagakerjaan({
  monthlySalary: 10000000,
  years: 30
});
console.log(bpjs.jhtBalance);

// Contoh: Estimasi PPh 21
const pph = calculatePPh21({
  annualIncome: 120000000,
  ptkpStatus: 'TK/0'
});
console.log(pph.annualTax);
```

## Konfigurasi

| Variabel Lingkungan | Default | Deskripsi |
|---------------------|---------|-----------|
| PORT | 3000 | Port HTTP untuk server web |

## Parameter Default Indonesia

| Parameter | Nilai | Dasar |
|-----------|-------|-------|
| Gaji Awal | Rp 120.000.000/tahun | Pendapatan kelas menengah |
| Inflasi | 3,5% | Inflasi tipikal Indonesia |
| Return Investasi | 9% | Portofolio campuran Indonesia |
| Iuran JHT Karyawan | 2% | Wajib per UU |
| Iuran JHT Pemberi Kerja | 3,7% | Wajib per UU |
| Iuran JP Karyawan | 1% | Wajib per UU |
| Iuran JP Pemberi Kerja | 2% | Wajib per UU |
| PTKP (TK/0) | Rp 54.000.000 | Batas tidak kena pajak 2024 |
| Pajak Deposito | 20% | Pajak final |

## Profil Alokasi Investasi Indonesia

| Profil | Alokasi | Return Esperasi | Std Dev |
|--------|---------|-----------------|---------|
| Konservatif | 20% Saham / 80% SBN+Deposito | 6,5% | 4% |
| Moderat | 50% Saham / 50% SBN | 8% | 7% |
| Pertumbuhan | 70% Saham / 30% SBN | 9,5% | 10% |
| Agresif | 100% Saham (IHSG) | 10% | 14% |
| Dana Pensiun | Mix Dana Pensiun + Reksa Dana | 7,5% | 6% |
| BPJS + Reksa Dana | BPJS JHT + Reksa Dana Pasar Uang | 6% | 3% |

## Disclaimer

**Alat ini hanya untuk tujuan edukasi dan perencanaan pensiun.** Ini bukan merupakan nasihat keuangan sesuai ketentuan Otoritas Jasa Keuangan (OJK). Hasil perhitungan berdasarkan asumsi sederhana dan mungkin tidak mencerminkan kondisi pasar sebenarnya atau peraturan perpajakan yang berlaku.

Perhitungan BPJS Ketenagakerjaan berdasarkan UU No. 24 Tahun 2011 tentang BPJS. Tarif PPh 21 berdasarkan UU Harmonisasi Peraturan Perpajakan (UU HPP). Konsultasikan dengan perencana keuangan bersertifikasi OJK untuk panduan perencanaan pensiun yang personal.

Simulasi Monte Carlo menggunakan pengambilan acak dan bersifat ilustratif, bukan prediksi masa depan. Performa masa lalu tidak menjamin hasil masa depan.

## Lisensi

MIT
