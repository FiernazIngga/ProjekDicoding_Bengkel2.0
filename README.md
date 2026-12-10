# Panduan Menjalankan Bengkel2.0

Dokumen ini menjelaskan langkah-langkah menjalankan aplikasi Bengkel2.0 di komputer lokal (Windows).

Aplikasi terdiri dari dua bagian:
- **Backend:** FastAPI (Python), untuk memproses database dan melakukan segmentasi pelanggan.
- **Frontend:** HTML, CSS, dan JavaScript, untuk menampilkan dashboard dan berkomunikasi dengan backend.

## 1. Persiapan

Pastikan perangkat sudah memiliki:

- Python 3.10 atau versi lebih baru.
- Git.
- Visual Studio Code.
- Microsoft Access Database Engine / Microsoft Access ODBC Driver yang sesuai dengan arsitektur Python.

## 2. Menjalankan Backend

Backend bertugas menerima file database Microsoft Access (`.mdb`), melakukan preprocessing, menjalankan model segmentasi, dan mengembalikan hasilnya ke frontend.

### Langkah 1 — Buka folder backend

1. Buka project Bengkel2.0 menggunakan Visual Studio Code.
2. Buka folder `backend`.
3. Klik menu **Terminal** pada bagian atas VS Code.
4. Pilih **New Terminal**.
5. Pastikan terminal berada di dalam folder `backend`.

Contoh:

```powershell
cd backend
```

### Langkah 2 — Buat virtual environment

Jalankan perintah:

```powershell
python -m venv venv
```

Virtual environment digunakan agar paket Python untuk project ini terpisah dari instalasi Python utama.

### Langkah 3 — Aktifkan virtual environment

Untuk Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Jika menggunakan Command Prompt (CMD):

```cmd
venv\Scripts\activate.bat
```

Jika berhasil, biasanya akan muncul tulisan `(venv)` di awal baris terminal.

### Langkah 4 — Install paket yang dibutuhkan

Pastikan file `requirements.txt` tersedia di folder backend.

Jalankan:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Perintah tersebut akan memasang seluruh library yang dibutuhkan backend.

### Langkah 5 — Jalankan backend

Setelah instalasi selesai, jalankan:

```powershell
python run.py
```

Jika berhasil, backend akan berjalan di:

```text
http://127.0.0.1:8000
```

Dokumentasi API dapat dibuka melalui:

http://127.0.0.1:8000/docs

**Penting:** Jangan tutup terminal backend selama aplikasi digunakan.

---

## 3. Menjalankan Frontend

Frontend merupakan tampilan aplikasi yang digunakan admin untuk mengunggah database dan melihat hasil segmentasi pelanggan.

### Langkah 1 — Buka folder frontend

1. Kembali ke Visual Studio Code.
2. Buka folder `frontend`.
3. Klik menu **Terminal**.
4. Pilih **New Terminal**.

Pastikan terminal berada di dalam folder `frontend`.

Contoh:

```powershell
cd frontend
```

### Langkah 2 — Jalankan HTTP Server

Jalankan perintah berikut:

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

Frontend sekarang sudah dapat berkomunikasi dengan backend.

**Penting:** Jangan tutup terminal frontend selama aplikasi digunakan.

---

## 4. Cara Menggunakan Aplikasi

Setelah backend dan frontend berhasil dijalankan:

1. Buka halaman Bengkel2.0 melalui browser.
2. Pilih file database Microsoft Access dengan format `.mdb`.
3. Klik tombol **Mulai Segmentasi**.
4. Tunggu hingga backend selesai memproses database.
5. Hasil segmentasi pelanggan akan ditampilkan pada dashboard.
6. Admin dapat melihat distribusi segmentasi, data pelanggan, dan profil cluster.
7. Admin juga dapat mengunduh hasil segmentasi dalam format CSV.

## 5. Susunan Terminal

Ketika aplikasi berjalan, diperlukan dua terminal terpisah.

| Terminal | Folder | Perintah |
|---|---|---|
| Terminal 1 | `backend` | `python run.py` |
| Terminal 2 | `frontend` | `python -m http.server 5500` |

Kedua terminal harus tetap berjalan selama aplikasi digunakan.

## 6. Menghentikan Aplikasi

Untuk menghentikan server:

1. Buka terminal backend.
2. Tekan `CTRL + C`.
3. Buka terminal frontend.
4. Tekan `CTRL + C`.

Server backend dan frontend akan berhenti.

## 7. Troubleshooting

| Masalah | Solusi |
|---|---|
| `python` tidak dikenali | Pastikan Python sudah terinstal dan masuk ke PATH. |
| `requirements.txt` tidak ditemukan | Pastikan terminal berada di folder `backend`. |
| Virtual environment tidak aktif | Jalankan kembali perintah aktivasi venv. |
| Driver Microsoft Access tidak ditemukan | Instal Microsoft Access Database Engine / ODBC Driver yang sesuai. |
| Backend tidak dapat diakses | Pastikan `python run.py` masih berjalan. |
| Frontend tidak dapat dibuka | Pastikan HTTP Server berjalan pada port 5500. |
| Gagal mengunggah database | Periksa koneksi frontend-backend, konfigurasi CORS, dan respons API. |

---

**Catatan:** Backend dan frontend harus dijalankan secara bersamaan agar seluruh fitur aplikasi Bengkel2.0 dapat digunakan.