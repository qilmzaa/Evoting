# SuaraKita — E-Voting Pemilihan Ketua Organisasi Sekolah

Aplikasi web e-voting modern untuk pemilihan ketua organisasi sekolah: landing page publik
bergaya korporat navy, login pemilih via **token** atau **kartu RFID**, bilik suara digital, dan
panel administrator lengkap (kandidat, pemilih, pengaturan, quick count).

**Stack:** React 18 + Vite + TypeScript · Tailwind CSS · framer-motion · lucide-react · Recharts ·
Node.js + Express · MySQL/MariaDB (XAMPP) · JWT (cookie httpOnly) · bcrypt · multer · zod · helmet

---

## 1. Prasyarat

- Node.js ≥ 18 (dites dengan Node 24)
- XAMPP (MySQL/MariaDB berjalan di port 3306)
- npm

## 2. Setup Database

1. Jalankan **XAMPP Control Panel** → Start modul **MySQL**.
2. Import skema + data contoh, pilih salah satu:
   - **phpMyAdmin**: buka `http://localhost/phpmyadmin` → tab *Import* → pilih file
     `database.sql` → *Go*.
   - **Terminal** (PowerShell):
     ```powershell
     Get-Content .\database.sql -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root --default-character-set=utf8mb4
     ```
3. Database `evoting_db` berisi:
   - 1 admin bawaan, 3 kandidat contoh, 5 pemilih contoh, pemilihan dalam status **ditutup**.

## 3. Menjalankan (Development)

Buka **dua terminal**:

```powershell
# Terminal 1 — Backend (port 3001)
cd server
npm install
npm run dev

# Terminal 2 — Frontend (port 5173 / 5174 bila terpakai)
cd client
npm install
npm run dev
```

Lalu buka URL yang tercetak Vite (mis. `http://localhost:5173`).
Client memakai **proxy Vite** ke `http://localhost:3001`, jadi tidak perlu konfigurasi CORS tambahan.

## 4. Variabel Environment (`server/.env`)

Salin `.env.example` menjadi `.env` bila belum ada.

| Variabel | Keterangan | Default |
| --- | --- | --- |
| `PORT` | Port API | `3001` |
| `DB_HOST` / `DB_PORT` | Host/port MySQL | `localhost` / `3306` |
| `DB_USER` / `DB_PASSWORD` | Kredensial MySQL | `root` / *(kosong)* |
| `DB_NAME` | Nama database | `evoting_db` |
| `JWT_SECRET` | Secret tanda tangan token sesi — **ganti di produksi** | nilai dev |
| `CLIENT_ORIGIN` | Origin yang diizinkan CORS (pisahkan koma) | `http://localhost:5173,...` |
| `COOKIE_SECURE` | `true` hanya jika sudah di belakang HTTPS | `false` |

## 5. Akun Bawaan

| Peran | Username | Password |
| --- | --- | --- |
| Administrator | `admin` | `admin123` |

> Password disimpan sebagai hash **bcrypt**. Segera ganti setelah pemasangan.

### Data contoh pemilih

| Nama | Token | UID RFID |
| --- | --- | --- |
| Ahmad Fauzi | `EV001A` | `A1B2C3D4` |
| Siti Rahma | `EV002B` | `B2C3D4E5` |
| Rizky Pratama | `EV003C` | `C3D4E5F6` |
| Dewi Lestari | `EV004D` | *(belum terdaftar)* |
| Budi Santoso | `EV005E` | `E5F6A7B8` |

## 6. Cara Mengujian

### a) Skrip otomatis (di folder `server`)

```powershell
cd server
npm test                 # 47 uji API: login admin, CRUD, token unik, RFID, voting, quick count, dst.
npm run test:concurrent  # 10 request voting SERENTAK untuk 1 pemilih → wajib hanya 1 suara tersimpan
```

Kedua skrip membersihkan data ujinya sendiri dan mengembalikan status pemilihan ke `ditutup`.

### b) Menguji RFID **tanpa alat reader**

Reader RFID keyboard-wedge pada dasarnya hanya "mengetik UID lalu menekan Enter".
Tanpa alat, cukup:

1. Buka `http://localhost:5173/masuk` → tab **Login RFID**.
2. Klik/fokus kolom **UID Kartu RFID** (otomatis ter-focus saat tab dibuka).
3. Ketik UID manual, mis. `A1B2C3D4`, lalu tekan **Enter** — identik dengan perilaku reader.
4. Untuk pendaftaran UID: panel admin → menu **Pemilih** → ikon **Nfc** pada baris pemilih →
   ketik/scan UID → Enter. UID duplikat akan ditolak.

### c) Checklist uji manual

| # | Skenario | Ekspektasi |
| --- | --- | --- |
| 1 | Login admin (`admin` / `admin123`) | Berhasil masuk ke dashboard |
| 2 | Login admin password salah | Pesan "Username atau password salah." |
| 3 | Tambah / ubah / hapus kandidat + foto JPG-PNG-WEBP ≤ 2 MB | Tersimpan; format/ukuran lain ditolak |
| 4 | Hapus kandidat yang sudah punya suara | Ditolak: "Kandidat sudah memiliki suara…" |
| 5 | Tambah pemilih | Token 6 karakter otomatis (tanpa 0/O/1/I/L) |
| 6 | Daftarkan UID RFID sama untuk 2 pemilih | Ditolak: "UID RFID sudah terdaftar pada pemilih lain." |
| 7 | Buat ulang token | Token baru muncul, token lama tidak berlaku |
| 8 | Login `/masuk` dengan token valid (yang belum memilih) | Masuk ke bilik suara |
| 9 | Login dengan token tak terdaftar | "Token tidak terdaftar…" |
| 10 | Login RFID dengan UID tak terdaftar | "Kartu RFID tidak terdaftar…" |
| 11 | Pilih kandidat → konfirmasi "Ya, Saya Yakin" | Halaman terima kasih → logout otomatis |
| 12 | Login lagi dengan token pemilih yang sama | **"Anda sudah menggunakan hak pilih."** (token & RFID) |
| 13 | Voting saat pemilihan ditutup | Ditolak + pesan; tombol nonaktif di UI |
| 14 | Quick count saat pemilihan dibuka | **Terkunci 403** (dijaga server, bukan sekadar menu) |
| 15 | Tutup pemilihan → buka quick count | Grafik batang & donut tampil, pemenang/seri/0 suara benar |
| 16 | Pemilih akses `/admin/quick-count` atau dashboard | Ditolak 401 oleh server |
| 17 | `npm run test:concurrent` | Hanya **1** suara tersimpan dari 10 request |
| 18 | Tampilan mobile (≤ 375 px) & desktop | Navbar hamburger, tabel dapat digeser, tanpa error console |
| 19 | Toggle dark mode | Tersimpan di localStorage, konsisten antar halaman |
| 20 | Cetak daftar token | Tombol cetak/PDF rapi, hanya tabel yang tercetak |

## 7. Build Produksi

```powershell
cd client && npm run build   # menghasilkan client/dist
cd ../server && npm start    # Express menyajikan API + client/dist di http://localhost:3001
```

Set `COOKIE_SECURE=true` dan `JWT_SECRET` unik bila dijalankan di belakang HTTPS.

## 8. Struktur Proyek

```
voting_web/
├── client/                  # React 18 + Vite + TS + Tailwind
│   └── src/
│       ├── components/      # landing, admin, kandidat, ui bersama
│       ├── pages/           # Landing, Masuk, Bilik, admin/*
│       ├── context/         # ThemeContext (dark mode), AuthContext (sesi)
│       └── lib/             # api.ts (fetch + cookie), types.ts
├── server/
│   ├── src/
│   │   ├── index.js         # Express + helmet + CORS + rate limit + statis
│   │   ├── db.js            # connection pool mysql2
│   │   ├── middleware/      # auth (JWT), upload (multer), rateLimit
│   │   ├── routes/          # auth, public, voting, admin
│   │   └── utils/
│   ├── uploads/             # foto kandidat (nama acak, hanya gambar)
│   └── tests/               # run.js (47 uji), concurrent-vote.js
├── database.sql             # skema + data contoh (siap import)
└── README.md
```

## 9. Jaminan "Satu Siswa = Satu Suara"

1. `votes.voter_id` bertanda **UNIQUE** di database.
2. Endpoint voting berjalan dalam **transaksi**: `SELECT … FOR UPDATE` baris pemilih → cek
   `status_memilih` → cek pemilihan dibuka → cek kandidat → `INSERT` vote → `UPDATE` status →
   `COMMIT`.
3. Error duplikat (`ER_DUP_ENTRY` / 1062) ditangkap dan dibalas
   **"Anda sudah menggunakan hak pilih."**
4. Identitas pemilih diambil dari **sesi server** (cookie JWT httpOnly), bukan dari body request.
5. Tombol voting dinonaktifkan setelah klik pertama (mencegah klik ganda di UI).
6. `npm run test:concurrent` membuktikan 10 request serentak hanya menghasilkan 1 suara.

## 10. Keamanan Lain

- Password admin di-hash **bcrypt**; cookie sesi `httpOnly` + `SameSite=Strict` (+ `Secure` opsional).
- Semua query memakai **parameter** (tanpa string concat); validasi input **zod**.
- **Rate limit** pada endpoint login; **helmet** untuk header keamanan; CORS terbatas.
- Upload foto: validasi MIME (JPG/PNG/WEBP), maks 2 MB, **nama file diacak**,
  folder upload tidak dapat mengeksekusi script.
- Token/UID tidak pernah muncul di endpoint publik; quick count tidak menampilkan UID RFID.
# Evoting
