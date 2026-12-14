# Panduan Menjalankan Bengkel2.0

Dokumen ini berisi panduan untuk menginstal, mengonfigurasi, menjalankan, dan menggunakan aplikasi **Bengkel2.0** pada komputer lokal dengan sistem operasi Windows.

Bengkel2.0 merupakan aplikasi berbasis web yang digunakan untuk mengolah data transaksi bengkel dan melakukan segmentasi pelanggan menggunakan model Machine Learning.

Aplikasi terdiri dari dua bagian utama:

- **Backend:** FastAPI (Python), bertugas menangani autentikasi, menerima file Microsoft Access (`.mdb`), melakukan preprocessing, menjalankan model segmentasi, dan menyediakan hasil pemrosesan melalui API.
- **Frontend:** HTML, CSS, dan JavaScript, bertugas menampilkan antarmuka aplikasi, dashboard, serta berkomunikasi dengan backend.

**Folder Frontend_Test tidak digunakan dalam implementasi utama dan hanya berfungsi sebagai media pengujian (testing). Oleh karena itu, Backend menjadi folder utama proyek.**

Database aplikasi menggunakan **MySQL/MariaDB** untuk menyimpan data akun administrator dan sesi login.

---

## 1. Persiapan

Pastikan perangkat sudah memiliki perangkat lunak berikut:

| Kebutuhan | Keterangan |
|---|---|
| Python | Versi 3.10 atau lebih baru |
| Git | Untuk mengambil dan mengelola source code |
| Visual Studio Code | Editor untuk membuka project |
| MySQL/MariaDB | Database untuk autentikasi aplikasi |
| Microsoft Access Database Engine / ODBC Driver | Untuk membaca file Microsoft Access (`.mdb`) |

Pastikan juga driver Microsoft Access memiliki arsitektur yang sesuai dengan Python yang digunakan, misalnya sama-sama 64-bit.

### 1.1 Struktur folder project

Pastikan struktur project kurang lebih seperti berikut:

```text
Dataset/
│
├── Backend_API/
│   ├── app/
│   ├── models/
│   ├── requirements.txt
│   ├── run.py
│   └── .env.example
│
└── frontend/
    ├── index.html
    ├── css/
    ├── js/
    └── ...
```

Nama folder frontend pada contoh di atas perlu disesuaikan jika nama folder di repository berbeda.

---

## 2. Menyiapkan Database

Backend menggunakan MySQL/MariaDB untuk menyimpan informasi akun administrator dan sesi autentikasi.

Sebelum menjalankan backend, lakukan langkah berikut:

1. Pastikan server MySQL/MariaDB sudah aktif.
2. Buat database untuk aplikasi Bengkel2.0.
3. Siapkan nama database, username, password, host, dan port database.

Contoh konfigurasi:

```sql
CREATE DATABASE bengkel2;
```

Nama database tersebut hanya contoh. Jika menggunakan nama berbeda, sesuaikan konfigurasi `.env`.

---

## 3. Menjalankan Backend

Backend bertugas memproses seluruh kebutuhan utama aplikasi, mulai dari autentikasi administrator hingga segmentasi pelanggan.

### Langkah 1 — Buka folder backend

1. Buka project Bengkel2.0 menggunakan Visual Studio Code.
2. Buka terminal baru melalui menu **Terminal → New Terminal**.
3. Masuk ke folder backend.

Jalankan:

```powershell
cd Backend_API
```

Pastikan terminal berada di dalam folder `Backend_API`.

### Langkah 2 — Buat virtual environment

Jalankan:

```powershell
python -m venv .venv
```

Virtual environment digunakan agar library Python untuk Bengkel2.0 terpisah dari instalasi Python utama.

### Langkah 3 — Aktifkan virtual environment

Untuk Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Jika menggunakan Command Prompt (CMD):

```cmd
.venv\Scripts\activate.bat
```

Jika berhasil, akan muncul tulisan `(.venv)` di awal baris terminal.

### Langkah 4 — Install library

Pastikan file `requirements.txt` tersedia di folder `Backend_API`.

Jalankan:

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Tunggu sampai seluruh library selesai diinstal.

### Langkah 5 — Konfigurasi environment

Backend membutuhkan file `.env` untuk menyimpan konfigurasi database dan akun administrator awal.

Buat file `.env` berdasarkan template `.env.example`.

Jalankan:

```powershell
Copy-Item .env.example .env
```

Buka file `.env`, kemudian sesuaikan nilainya dengan konfigurasi database lokal.

Contoh:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_NAME=bengkel2
DB_USER=root
DB_PASSWORD=password_database

INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=password_awal_admin
```

**Perhatian:**

- Sesuaikan `DB_USER` dan `DB_PASSWORD` dengan akun MariaDB/MySQL yang digunakan.
- `INITIAL_ADMIN_EMAIL` dan `INITIAL_ADMIN_PASSWORD` digunakan untuk konfigurasi akun administrator awal.
- Ganti seluruh nilai contoh dengan konfigurasi milik sendiri.
- Jangan membagikan file `.env` dan jangan mengunggahnya ke GitHub.

### Langkah 6 — Jalankan backend

Setelah konfigurasi selesai, jalankan:

```powershell
python run.py
```

Jika berhasil, backend akan berjalan pada alamat:

```text
http://127.0.0.1:8000
```

Dokumentasi API dapat diakses melalui:

http://127.0.0.1:8000/docs

**Penting:** Jangan tutup terminal backend selama aplikasi digunakan.

---

## 4. Menyiapkan Akun Administrator

Sebelum menggunakan fitur login, pastikan tabel database dan akun administrator awal sudah disiapkan.

Jika project belum memiliki akun administrator, jalankan script inisialisasi database yang tersedia:

```powershell
python test_database.py
```

Script tersebut menggunakan konfigurasi dari `.env` untuk menyiapkan akun administrator awal.

Pastikan proses berhasil sebelum melanjutkan.

**Catatan:** Jalankan script ini sesuai kebutuhan inisialisasi. Jangan menganggapnya sebagai perintah yang harus dijalankan setiap kali aplikasi dibuka.

---

## 5. Menjalankan Frontend

Frontend merupakan bagian yang menampilkan halaman login, dashboard segmentasi, dan fitur pengelolaan data pelanggan.

### Langkah 1 — Buka terminal baru

Jangan menghentikan terminal backend.

Buka terminal kedua melalui menu **Terminal → New Terminal**.

Pastikan terminal berada di folder utama project, kemudian masuk ke folder frontend.

Contoh:

```powershell
cd frontend
```

Sesuaikan nama folder dengan struktur project yang sebenarnya.

### Langkah 2 — Jalankan HTTP Server

Jalankan:

```powershell
python -m http.server 5500
```

Jika berhasil, akan muncul pesan seperti:

```text
Serving HTTP on :: port 5500 ...
```

### Langkah 3 — Buka aplikasi

Buka browser dan akses:

http://127.0.0.1:5500

Frontend sekarang dapat diakses melalui browser dan berkomunikasi dengan backend.

**Penting:** Jangan tutup terminal frontend selama aplikasi digunakan.

---

## 6. Cara Menggunakan Aplikasi

Setelah backend dan frontend berhasil dijalankan, ikuti langkah berikut:

### 6.1 Login Administrator

1. Buka halaman Bengkel2.0 melalui browser.
2. Masukkan email dan password administrator awal.
3. Ikuti proses inisialisasi atau pengaturan kredensial apabila diminta oleh aplikasi.
4. Setelah berhasil login, pengguna akan diarahkan ke halaman dashboard.

### 6.2 Melakukan Segmentasi Pelanggan

1. Pilih file database Microsoft Access dengan format `.mdb`.
2. Klik tombol **Mulai Segmentasi**.
3. Tunggu hingga backend selesai menerima dan memproses file.
4. Backend akan melakukan konversi data, preprocessing, dan menjalankan model segmentasi.
5. Setelah proses berhasil, hasil segmentasi akan dikirimkan kembali ke frontend.

### 6.3 Melihat Hasil Segmentasi

Pada dashboard, administrator dapat melihat informasi hasil pengolahan, seperti:

- Distribusi jumlah pelanggan pada setiap cluster.
- Karakteristik atau profil masing-masing cluster.
- Data pelanggan berdasarkan hasil segmentasi.
- Informasi yang digunakan untuk membantu menentukan strategi promosi.

### 6.4 Mengunduh Hasil Segmentasi

Administrator dapat mengunduh hasil segmentasi dalam format CSV melalui fitur download yang tersedia pada dashboard.

---

## 7. Susunan Terminal

Ketika aplikasi berjalan, diperlukan dua terminal terpisah.

| Terminal | Folder | Perintah |
|---|---|---|
| Terminal 1 | `Backend_API` | `python run.py` |
| Terminal 2 | `frontend` | `python -m http.server 5500` |

Kedua terminal harus tetap berjalan selama aplikasi digunakan.

---

## 8. Menghentikan Aplikasi

Untuk menghentikan aplikasi:

1. Buka terminal backend.
2. Tekan `CTRL + C`.
3. Buka terminal frontend.
4. Tekan `CTRL + C`.

Kedua server akan berhenti setelah menerima perintah tersebut.

Virtual environment juga dapat dinonaktifkan dengan:

```powershell
deactivate
```

---

## 9. Troubleshooting

| Masalah | Kemungkinan penyebab dan solusi |
|---|---|
| `python` tidak dikenali | Pastikan Python sudah terinstal dan terdaftar pada PATH. |
| `requirements.txt` tidak ditemukan | Pastikan terminal berada di dalam folder `Backend_API`. |
| Virtual environment tidak aktif | Jalankan kembali perintah aktivasi `.venv`. |
| Modul Python tidak ditemukan | Aktifkan virtual environment dan instal ulang library dari `requirements.txt`. |
| Koneksi database gagal | Periksa apakah MySQL/MariaDB aktif dan konfigurasi database pada `.env` sudah benar. |
| Tabel database belum tersedia | Jalankan proses inisialisasi database sesuai script yang disediakan project. |
| Login gagal | Periksa email, password, dan status akun administrator. |
| Driver Microsoft Access tidak ditemukan | Instal Access Database Engine / ODBC Driver dengan arsitektur yang sesuai. |
| Backend tidak dapat diakses | Pastikan `python run.py` masih berjalan pada port 8000. |
| Frontend tidak dapat dibuka | Pastikan HTTP Server masih berjalan pada port 5500. |
| Gagal mengunggah database | Periksa format file `.mdb`, koneksi frontend-backend, konfigurasi CORS, dan respons API. |
| Hasil segmentasi gagal diunduh | Pastikan proses segmentasi berhasil dan file hasil masih tersedia di backend. |

---

## 10. Catatan Penting

1. Backend dan frontend harus dijalankan secara bersamaan.
2. Server database MySQL/MariaDB harus aktif sebelum backend dijalankan.
3. File `.env` harus dikonfigurasi sesuai lingkungan komputer masing-masing.
4. Jangan mengunggah file `.env`, database pelanggan, atau hasil pengolahan yang bersifat pribadi ke repository publik.
5. Jangan menghapus file model segmentasi yang dibutuhkan backend.
6. Pastikan driver Microsoft Access sudah terpasang sebelum melakukan upload file `.mdb`.

**Kesimpulan:** Untuk menjalankan Bengkel2.0, administrator perlu menyiapkan database, menjalankan backend FastAPI, kemudian menjalankan frontend melalui HTTP Server. Setelah kedua server aktif, aplikasi dapat digunakan untuk login, mengunggah database Microsoft Access, melakukan segmentasi pelanggan, melihat hasil analisis, dan mengunduh hasil segmentasi dalam format CSV.
