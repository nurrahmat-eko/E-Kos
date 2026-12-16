# E-Kos — Dokumentasi Pengujian API (Postman & Newman)

_Panduan menjalankan dan membaca koleksi uji end-to-end backend E-Kos._

| Informasi        | Keterangan                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Koleksi          | `backend/postman/E-Kos.postman_collection.json` (13 folder, 166 request, 515 asersi)         |
| Environment      | `backend/postman/E-Kos.local.postman_environment.json`                                       |
| Fixtures         | `backend/postman/fixtures/` (`sample.png`, `sample.pdf`, `fake.png`)                         |
| Laporan          | `backend/postman/reports/newman-report.json` (dibuat `npm run test:api:report`, tidak di-commit) |
| Acuan kontrak    | SDD Backend Bagian 5 dan Kontrak API Tambahan (Bagian 4) di `docs/e_kos_backend_execution_prompts.md` |
| Cakupan endpoint | 58 dari 58 route `/api/v1`, ditambah `/health` dan `/storage/rooms/*`                         |

---

## 1. Ringkasan

Koleksi menguji backend dari luar seperti klien sungguhan: membuat akun, mengunggah identitas, membayar sewa simulasi, mengajukan refund, dan seterusnya, lalu memeriksa status HTTP, isi `data`, kode error, header, dan efek samping (notifikasi, audit log, status kamar). Setiap request punya skrip uji otomatis dan deskripsi (tujuan, endpoint, akses, body, daftar pemeriksaan) yang tampil di tab _Documentation_ Postman.

Folder saling bergantung. Folder awal membuat data dan menyimpan id/token ke environment, folder berikutnya memakainya. Jalankan selalu dari `00`. Akun, nomor kamar, dan nama layanan diberi akhiran `runId` sehingga koleksi bisa diulang tanpa mereset database.

## 2. Prasyarat

1. Database sudah di-migrate dan di-seed (`npx prisma migrate deploy` atau `migrate dev`, lalu `npm run db:seed`).
2. Server berjalan di `baseUrl` (default `http://localhost:4000`).
3. Batas laju dinaikkan, karena satu run memakai puluhan login/register dan unggahan:
   `API_RATE_LIMIT_MAX=1000`, `AUTH_RATE_LIMIT_MAX=1000`, `UPLOAD_RATE_LIMIT_MAX=1000`. Bisa lewat `.env` atau variabel proses saat menjalankan server.
4. `adminEmail` dan `adminPassword` di environment sama dengan `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` server.
5. `CRON_ENABLED=false` dianjurkan agar job tengah malam tidak mengubah data di tengah run.

## 3. Cara Menjalankan

**Newman (CLI)**, dari folder `backend/`:

```powershell
npm run test:api          # reporter cli
npm run test:api:report   # reporter cli + JSON ke postman/reports/newman-report.json
```

Menjalankan sebagian folder (tetap mulai dari `00`):

```powershell
npx newman run postman/E-Kos.postman_collection.json -e postman/E-Kos.local.postman_environment.json --working-dir postman --folder "00 Health" --folder "01 Auth"
```

**Postman app:**

1. Import kedua berkas JSON di `backend/postman/`.
2. _Settings > General > Working directory_ diarahkan ke folder `backend/postman` agar berkas `fixtures/` ditemukan.
3. Pilih environment **E-Kos Local**, lalu jalankan koleksi lewat _Collection Runner_ tanpa mengubah urutan.

**Terhadap container (Docker Compose):** atur `API_RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `UPLOAD_RATE_LIMIT_MAX`, dan `SEED_ADMIN_*` di `.env.docker` seperti di atas, jalankan `docker compose --env-file .env.docker exec api npm run db:seed`, lalu jalankan Newman dari host dengan `baseUrl` yang sama.

## 4. Variabel Environment

Variabel yang diisi manual:

| Variabel                  | Fungsi                                                 |
| ------------------------- | ------------------------------------------------------ |
| `baseUrl`                 | Alamat server, tanpa `/` di akhir                      |
| `adminEmail`              | Sama dengan `SEED_ADMIN_EMAIL`                         |
| `adminPassword`           | Sama dengan `SEED_ADMIN_PASSWORD`                      |
| `userPassword`            | Password akun User yang dibuat di folder 01            |
| `user2Password`           | Password awal User2                                    |
| `user2NewPassword`        | Password baru User2 setelah reset admin (folder 02)    |
| `user3Password`           | Password User3                                         |
| `refundDestinationNumber` | Nomor tujuan refund simulasi (dipakai untuk uji _mask_) |

Variabel lain (`runId`, email akun uji, `*Token`, `*Id`, URL berkas, tanggal WIB) diisi otomatis oleh skrip. Tanggal (`todayWIB`, `futureDateWIB`, `manualEndDate`, `billDueDate`, `reportFrom`, `reportTo`) dihitung ulang sebelum setiap request oleh skrip _pre-request_ tingkat koleksi.

Akun yang dipakai:

| Akun  | Peran di skenario                                                                 |
| ----- | --------------------------------------------------------------------------------- |
| Admin | Akun seed; mengelola kamar, verifikasi, keputusan pembayaran/refund, laporan      |
| User  | Penyewa utama: identitas disetujui, sewa awal, perpanjangan, refund, tagihan, pengaduan |
| User2 | Uji reset password, wajib ganti password, IDOR, dan sewa manual                   |
| User3 | Uji penonaktifan akun, dan akun tanpa identitas/sewa yang ditolak di endpoint penyewa |

## 5. Alur Folder

| Folder                          | Request | Cakupan                                                                                     |
| ------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `00 Health`                     | 1       | Server hidup, `db: "up"`, `redis` bernilai `up`/`down`/`disabled`                            |
| `01 Auth`                       | 9       | Registrasi, email _case-insensitive_, login, cookie `ekos_token`, profil                    |
| `02 Admin Pengguna`             | 16      | Daftar akun, reset password, `PASSWORD_CHANGE_REQUIRED`, nonaktif/aktif, pencabutan token   |
| `03 Kamar & Katalog`            | 18      | Tipe kamar, kamar + foto, harga, diskon, peraturan, katalog publik, simulasi harga          |
| `04 Identitas & Berkas`         | 14      | Unggah identitas, _magic bytes_, verifikasi admin, berkas privat dan IDOR                   |
| `05 Pembayaran Sewa Awal`       | 21      | Pembayaran simulasi, penguncian kamar, batal mandiri, bukti JSON/PDF, keputusan admin       |
| `06 Sewa & Perpanjangan`        | 11      | Sewa aktif, sewa manual, perpanjangan                                                       |
| `07 Refund`                     | 17      | Pengajuan, blokir dua arah dengan perpanjangan, penolakan, pengajuan ulang, _masking_       |
| `08 Layanan & Tagihan`          | 14      | Layanan tambahan, tagihan, pembayaran tagihan, pembatalan                                   |
| `09 Pengaduan`                  | 12      | Pengaduan + lampiran, catatan internal vs terlihat, transisi status                         |
| `10 Notifikasi`                 | 5       | Daftar notifikasi, tandai dibaca, tandai semua                                              |
| `11 Dashboard, Laporan, Audit`  | 9       | Dashboard, laporan, ekspor CSV/PDF, audit log                                               |
| `12 Keamanan & Logout`          | 19      | Token tidak valid, SQL injection, XSS, header keamanan, path traversal, logout, tanpa token |

## 6. Uji Keamanan (NFR-01, NFR-02)

Selain pemeriksaan akses yang tersebar di folder 02–11 (peran, IDOR berkas dan bukti, akun nonaktif, _masking_ nomor tujuan refund), folder `12` berisi uji sanitasi masukan.

**SQL injection.** Semua akses database lewat Prisma, yang mengirim nilai sebagai parameter terikat. Query mentah hanya dipakai untuk `SELECT ... FOR UPDATE` dan selalu memakai _tagged template_ `$queryRaw\`...\`` (nilai di `${}` menjadi parameter, bukan teks SQL). Tidak ada `$queryRawUnsafe` atau `$executeRawUnsafe`. Uji yang membuktikannya:

| Uji                                        | Payload                        | Harapan                                             |
| ------------------------------------------ | ------------------------------ | --------------------------------------------------- |
| Kata kunci pencarian sebagai teks          | `search=' OR '1'='1' --`       | `200`, `data` kosong, `meta.total = 0`              |
| Parameter ID                               | `/public/rooms/1' OR '1'='1`   | `400 VALIDATION_ERROR` (wajib UUID)                 |
| Filter enum                                | `status=APPROVED' OR 1=1--`    | `400 VALIDATION_ERROR`                              |
| Password login                             | `' OR '1'='1' --`              | `401 INVALID_CREDENTIALS`, tanpa `Set-Cookie`       |
| Operator injection                         | `email: { "contains": "@" }`   | `400 VALIDATION_ERROR` (Zod mewajibkan string)      |

**XSS.** API hanya mengirim JSON dengan `X-Content-Type-Options: nosniff` dan CSP dari Helmet, dan Frontend React meng-escape teks saat render. Sebagai lapisan tambahan, middleware `validate` menolak teks bebas di body dan query yang berisi awal tag HTML (`<` yang langsung diikuti huruf, `/`, `!`, atau `?`) dengan `400 VALIDATION_ERROR`. Field password dikecualikan. Tanda `<` biasa seperti `suhu < 20` tetap diterima. Ekspor CSV menetralkan _formula injection_ (sel yang diawali `=`, `+`, `-`, `@` diberi apostrof).

| Uji                                  | Payload                                  | Harapan                       |
| ------------------------------------ | ---------------------------------------- | ----------------------------- |
| Registrasi                           | `name: <script>alert(1)</script>`        | `400`, `details.path = name`  |
| Judul pengaduan (multipart)          | `<img src=x onerror=alert(1)>`           | `400`, `details.path = title` |
| Catatan admin                        | `<a href="javascript:alert(1)">`         | `400`, `details.path = note`  |
| Query pencarian                      | `search=<script>…`                       | `400`, `details.path = search`|
| Teks biasa dengan `<`                | `Suhu AC < 20 derajat`                   | `201`                         |

**Header dan berkas.** Respons API memuat `Content-Type: application/json`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy`, dan `X-Frame-Options`, tanpa `X-Powered-By`. Nama berkas privat wajib `<uuid>.<jpg|png|pdf>`, jadi `../../.env` ditolak `400`; folder statis `/storage/rooms` tidak bisa dipakai membaca `storage/private` (`404`).

## 7. Hasil Run Terakhir

Dijalankan 16 Desember 2026 setelah penambahan Redis, dua kali: dengan Redis (`REDIS_URL` diisi) dan tanpa Redis (`REDIS_URL` kosong). Hasil keduanya sama. Koleksi bisa dijalankan dalam kedua mode tanpa perubahan.

| Metrik        | Dieksekusi | Gagal |
| ------------- | ---------- | ----- |
| Request       | 166        | 0     |
| Test script   | 166        | 0     |
| Asersi        | 515        | 0     |
| Durasi total  | ± 18 detik | –     |

## 8. Masalah Umum

| Gejala                                         | Penyebab dan solusi                                                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `429 RATE_LIMITED` di tengah run               | Batas laju default terlalu rendah untuk satu run. Naikkan ketiga `*_RATE_LIMIT_MAX` lalu restart server |
| `Login Admin` gagal `401`                      | `adminEmail`/`adminPassword` tidak sama dengan akun seed                                              |
| Unggahan gagal `INVALID_FILE` atau berkas tidak ditemukan | _Working directory_ bukan `backend/postman` (Postman app) atau `--working-dir postman` terlewat |
| Banyak kegagalan beruntun setelah satu gagal   | Folder saling bergantung. Perbaiki kegagalan pertama, lalu jalankan ulang dari `00`                   |
| Uji tanpa token mendapat `200`                 | Cookie jar Postman masih menyimpan `ekos_token`. Jalankan folder 12 utuh (logout sebelum uji tanpa token) |

## 9. Daftar Skenario Uji

Kolom **Akses** menunjukkan token Bearer yang dipakai (`–` berarti tanpa header Authorization). Kolom **Status** adalah status HTTP yang diharapkan, dan **Asersi** jumlah pemeriksaan otomatis di request itu. Detail pemeriksaan per request ada di deskripsi request dalam koleksi.

#### 00 Health

Server hidup dan terhubung ke database (field db tersedia mulai Tahap 1).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 1 | Health check | `GET /health` | – | 200 | 3 |

#### 01 Auth

Registrasi, login, dan profil (SRS-1.1, SDD 5.2 A). Menyiapkan akun User dan User2 unik per run.

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 2 | Register User | `POST /api/v1/auth/register` | – | 201 | 4 |
| 3 | Register User2 | `POST /api/v1/auth/register` | – | 201 | 2 |
| 4 | Register email duplikat (beda huruf besar) ditolak | `POST /api/v1/auth/register` | – | 409 | 3 |
| 5 | Register password terlalu pendek ditolak | `POST /api/v1/auth/register` | – | 400 | 3 |
| 6 | Login Admin | `POST /api/v1/auth/login` | – | 200 | 5 |
| 7 | Login User | `POST /api/v1/auth/login` | – | 200 | 4 |
| 8 | Login User2 | `POST /api/v1/auth/login` | – | 200 | 3 |
| 9 | Login password salah ditolak | `POST /api/v1/auth/login` | – | 401 | 3 |
| 10 | Profil User (me) | `GET /api/v1/auth/me` | User | 200 | 6 |

#### 02 Admin Pengguna

Daftar akun, reset password, wajib ganti password, nonaktif/aktif (SRS-1.2, SRS-1.3).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 11 | Daftar pengguna (cari email) | `GET /api/v1/admin/users?…` | Admin | 200 | 6 |
| 12 | Daftar pengguna oleh User ditolak | `GET /api/v1/admin/users` | User | 403 | 3 |
| 13 | Reset password User2 | `POST /api/v1/admin/users/{{user2Id}}/reset-password` | Admin | 200 | 3 |
| 14 | Token lama User2 ditolak setelah reset | `GET /api/v1/auth/me` | User2 (token lama) | 401 | 3 |
| 15 | Login User2 dengan password sementara | `POST /api/v1/auth/login` | – | 200 | 4 |
| 16 | User2 diblokir sebelum ganti password | `GET /api/v1/auth/me` | User2 | 403 | 3 |
| 17 | Ganti password konfirmasi tidak cocok ditolak | `POST /api/v1/auth/change-password` | User2 | 400 | 3 |
| 18 | Ganti password User2 | `POST /api/v1/auth/change-password` | User2 | 200 | 2 |
| 19 | User2 bisa akses setelah ganti password | `GET /api/v1/auth/me` | User2 | 200 | 3 |
| 20 | Register User3 | `POST /api/v1/auth/register` | – | 201 | 2 |
| 21 | Login User3 | `POST /api/v1/auth/login` | – | 200 | 3 |
| 22 | Nonaktifkan User3 | `PATCH /api/v1/admin/users/{{user3Id}}/status` | Admin | 200 | 3 |
| 23 | Token User3 langsung ditolak setelah nonaktif | `GET /api/v1/auth/me` | User3 | 403 | 3 |
| 24 | Login User3 nonaktif ditolak | `POST /api/v1/auth/login` | – | 403 | 3 |
| 25 | Aktifkan kembali User3 | `PATCH /api/v1/admin/users/{{user3Id}}/status` | Admin | 200 | 3 |
| 26 | Login ulang User3 | `POST /api/v1/auth/login` | – | 200 | 3 |

#### 03 Kamar & Katalog

Tipe kamar, kamar, harga, diskon, peraturan, katalog publik (SRS-2.1, SRS-2.2).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 27 | Buat tipe kamar | `POST /api/v1/admin/room-types` | Admin | 201 | 2 |
| 28 | Ubah tipe kamar | `PATCH /api/v1/admin/room-types/{{roomTypeId}}` | Admin | 200 | 2 |
| 29 | Daftar tipe kamar (admin) | `GET /api/v1/admin/room-types` | Admin | 200 | 3 |
| 30 | Buat tipe kamar oleh User ditolak | `POST /api/v1/admin/room-types` | User | 403 | 3 |
| 31 | Atur harga bulanan | `PUT /api/v1/admin/pricing/{{roomTypeId}}` | Admin | 200 | 3 |
| 32 | Harga nol ditolak | `PUT /api/v1/admin/pricing/{{roomTypeId}}` | Admin | 400 | 3 |
| 33 | Atur diskon 6 dan 12 bulan | `PUT /api/v1/admin/discounts` | Admin | 200 | 2 |
| 34 | Terbitkan peraturan kos versi baru | `POST /api/v1/admin/house-rules` | Admin | 201 | 3 |
| 35 | Buat kamar A (dengan foto) | `POST /api/v1/admin/rooms` | Admin | 201 | 4 |
| 36 | Buat kamar B | `POST /api/v1/admin/rooms` | Admin | 201 | 2 |
| 37 | Nomor kamar duplikat ditolak | `POST /api/v1/admin/rooms` | Admin | 409 | 3 |
| 38 | Foto kamar bisa diakses publik | `GET {{roomPhotoUrl}}` | – | 200 | 2 |
| 39 | Kamar B ke Dalam Perawatan | `PATCH /api/v1/admin/rooms/{{room2Id}}` | Admin | 200 | 3 |
| 40 | Kamar B kembali Tersedia | `PATCH /api/v1/admin/rooms/{{room2Id}}` | Admin | 200 | 3 |
| 41 | Status LOCKED manual ditolak | `PATCH /api/v1/admin/rooms/{{room2Id}}` | Admin | 400 | 3 |
| 42 | Katalog kamar publik | `GET /api/v1/public/rooms` | – | 200 | 3 |
| 43 | Detail kamar + simulasi harga | `GET /api/v1/public/rooms/{{roomId}}` | – | 200 | 5 |
| 44 | Peraturan kos terbaru | `GET /api/v1/public/house-rules/latest` | – | 200 | 3 |

#### 04 Identitas & Berkas

Unggah identitas, verifikasi admin, dan akses berkas privat (SRS-3.1, SRS-3.2, SDD 3.3).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 45 | Unggah identitas User | `POST /api/v1/identity` | User | 201 | 4 |
| 46 | Unggah ulang saat menunggu verifikasi ditolak | `POST /api/v1/identity` | User | 409 | 3 |
| 47 | Berkas palsu (magic bytes) ditolak | `POST /api/v1/identity` | User2 | 400 | 3 |
| 48 | Unggah identitas User2 | `POST /api/v1/identity` | User2 | 201 | 2 |
| 49 | Status identitas User | `GET /api/v1/identity/me` | User | 200 | 3 |
| 50 | Antrean verifikasi identitas (admin) | `GET /api/v1/admin/identities?…` | Admin | 200 | 4 |
| 51 | Minta perbaikan tanpa instruksi ditolak | `PATCH /api/v1/admin/identities/{{user2IdentityId}}/decision` | Admin | 400 | 3 |
| 52 | Setujui identitas User | `PATCH /api/v1/admin/identities/{{identityId}}/decision` | Admin | 200 | 3 |
| 53 | Minta perbaikan identitas User2 | `PATCH /api/v1/admin/identities/{{user2IdentityId}}/decision` | Admin | 200 | 3 |
| 54 | Unggah ulang identitas User2 | `POST /api/v1/identity` | User2 | 201 | 3 |
| 55 | Setujui identitas User2 | `PATCH /api/v1/admin/identities/{{user2IdentityId}}/decision` | Admin | 200 | 2 |
| 56 | Berkas identitas oleh pemilik | `GET {{identityFileUrl}}` | User | 200 | 3 |
| 57 | Berkas identitas oleh pengguna lain ditolak (IDOR) | `GET {{identityFileUrl}}` | User2 | 403 | 3 |
| 58 | Berkas identitas oleh admin | `GET {{identityFileUrl}}` | Admin | 200 | 1 |

#### 05 Pembayaran Sewa Awal

Kirim pembayaran simulasi, kunci kamar, batal mandiri, bukti, dan keputusan admin (SRS-4.1 s.d. SRS-4.5, SDD 4.2).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 59 | Tanpa persetujuan peraturan ditolak | `POST /api/v1/payments/initial-rent` | User | 400 | 3 |
| 60 | Identitas belum disetujui ditolak (User3) | `POST /api/v1/payments/initial-rent` | User3 | 403 | 3 |
| 61 | Kirim pembayaran User kamar A 6 bulan | `POST /api/v1/payments/initial-rent` | User | 201 | 6 |
| 62 | Status kamar A = LOCKED | `GET /api/v1/public/rooms/{{roomId}}` | – | 200 | 3 |
| 63 | Kamar A sudah terkunci (User2) ditolak | `POST /api/v1/payments/initial-rent` | User2 | 409 | 3 |
| 64 | Transaksi sewa awal ganda User ditolak | `POST /api/v1/payments/initial-rent` | User | 409 | 3 |
| 65 | Kirim pembayaran User2 kamar B 1 bulan | `POST /api/v1/payments/initial-rent` | User2 | 201 | 3 |
| 66 | Batalkan pembayaran milik orang lain ditolak | `POST /api/v1/payments/{{payment2Id}}/cancel` | User | 403 | 3 |
| 67 | Batalkan pembayaran User2 (mandiri) | `POST /api/v1/payments/{{payment2Id}}/cancel` | User2 | 200 | 3 |
| 68 | Status kamar B = AVAILABLE | `GET /api/v1/public/rooms/{{room2Id}}` | – | 200 | 3 |
| 69 | Batalkan ulang ditolak | `POST /api/v1/payments/{{payment2Id}}/cancel` | User2 | 409 | 3 |
| 70 | Riwayat pembayaran User | `GET /api/v1/payments/me` | User | 200 | 3 |
| 71 | Bukti transaksi oleh pemilik | `GET /api/v1/payments/{{paymentId}}/receipt` | User | 200 | 4 |
| 72 | Bukti transaksi PDF | `GET /api/v1/payments/{{paymentId}}/receipt?…` | User | 200 | 2 |
| 73 | Bukti transaksi oleh pengguna lain ditolak (IDOR) | `GET /api/v1/payments/{{paymentId}}/receipt` | User2 | 403 | 3 |
| 74 | Antrean pembayaran (admin) | `GET /api/v1/admin/payments?…` | Admin | 200 | 4 |
| 75 | Tolak tanpa alasan ditolak | `PATCH /api/v1/admin/payments/{{paymentId}}/decision` | Admin | 400 | 3 |
| 76 | Setujui pembayaran sewa awal | `PATCH /api/v1/admin/payments/{{paymentId}}/decision` | Admin | 200 | 4 |
| 77 | Putuskan ulang ditolak | `PATCH /api/v1/admin/payments/{{paymentId}}/decision` | Admin | 409 | 3 |
| 78 | Status kamar A = OCCUPIED | `GET /api/v1/public/rooms/{{roomId}}` | – | 200 | 3 |
| 79 | User kini penyewa aktif | `GET /api/v1/auth/me` | User | 200 | 3 |

#### 06 Sewa & Perpanjangan

Sewa aktif, sewa manual, dan perpanjangan (SRS-5.1, SRS-6.1).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 80 | Sewa saya (User) | `GET /api/v1/leases/me` | User | 200 | 5 |
| 81 | Daftar sewa (admin) | `GET /api/v1/admin/leases?…` | Admin | 200 | 3 |
| 82 | Sewa manual User2 di kamar B | `POST /api/v1/admin/leases/manual` | Admin | 201 | 5 |
| 83 | Sewa manual ganda ditolak | `POST /api/v1/admin/leases/manual` | Admin | 409 | 3 |
| 84 | Sewa manual tanggal mulai di masa depan ditolak | `POST /api/v1/admin/leases/manual` | Admin | 400 | 3 |
| 85 | Nonaktifkan penyewa aktif ditolak | `PATCH /api/v1/admin/users/{{userId}}/status` | Admin | 409 | 3 |
| 86 | Perpanjangan oleh non-penyewa ditolak (User3) | `POST /api/v1/payments/renewal` | User3 | 403 | 3 |
| 87 | Kirim perpanjangan User 1 bulan | `POST /api/v1/payments/renewal` | User | 201 | 4 |
| 88 | Perpanjangan ganda ditolak | `POST /api/v1/payments/renewal` | User | 409 | 3 |
| 89 | Setujui perpanjangan | `PATCH /api/v1/admin/payments/{{renewalPaymentId}}/decision` | Admin | 200 | 3 |
| 90 | Sewa User: bulan akumulasi = 7 | `GET /api/v1/leases/me` | User | 200 | 4 |

#### 07 Refund

Pengajuan, blokir dua arah, penolakan, pengajuan ulang 1x, persetujuan (SRS-7.1, SRS-7.2, BR-14).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 91 | Refund sewa awal diblokir (sudah ada perpanjangan) | `POST /api/v1/refunds` | User | 409 | 3 |
| 92 | Alasan refund terlalu pendek ditolak | `POST /api/v1/refunds` | User | 400 | 3 |
| 93 | Ajukan refund perpanjangan | `POST /api/v1/refunds` | User | 201 | 5 |
| 94 | Refund ganda ditolak | `POST /api/v1/refunds` | User | 409 | 3 |
| 95 | Perpanjangan diblokir saat refund berjalan | `POST /api/v1/payments/renewal` | User | 409 | 3 |
| 96 | Refund saya (nomor tujuan tersamar) | `GET /api/v1/refunds/me` | User | 200 | 3 |
| 97 | Antrean refund (admin) | `GET /api/v1/admin/refunds?…` | Admin | 200 | 4 |
| 98 | Detail refund (admin, nomor lengkap) | `GET /api/v1/admin/refunds/{{refundId}}` | Admin | 200 | 3 |
| 99 | Mulai tinjau refund | `PATCH /api/v1/admin/refunds/{{refundId}}/status` | Admin | 200 | 3 |
| 100 | Tolak refund tanpa alasan ditolak | `PATCH /api/v1/admin/refunds/{{refundId}}/status` | Admin | 400 | 3 |
| 101 | Tolak refund (data tujuan tidak valid) | `PATCH /api/v1/admin/refunds/{{refundId}}/status` | Admin | 200 | 3 |
| 102 | Transisi dari REJECTED ditolak | `PATCH /api/v1/admin/refunds/{{refundId}}/status` | Admin | 409 | 3 |
| 103 | Ajukan ulang refund (percobaan ke-2) | `POST /api/v1/refunds` | User | 201 | 3 |
| 104 | Setujui refund ulang | `PATCH /api/v1/admin/refunds/{{refund2Id}}/status` | Admin | 200 | 3 |
| 105 | Sewa User: bulan akumulasi = 6 | `GET /api/v1/leases/me` | User | 200 | 4 |
| 106 | Tandai refund selesai | `PATCH /api/v1/admin/refunds/{{refund2Id}}/status` | Admin | 200 | 3 |
| 107 | Ajukan lagi setelah diproses ditolak | `POST /api/v1/refunds` | User | 409 | 3 |

#### 08 Layanan & Tagihan

Layanan tambahan, tagihan, pembayaran tagihan, pembatalan (SRS-8.1, SRS-8.2).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 108 | Buat layanan tambahan | `POST /api/v1/admin/services` | Admin | 201 | 2 |
| 109 | Daftar layanan tambahan | `GET /api/v1/admin/services` | Admin | 200 | 3 |
| 110 | Ubah tarif layanan | `PATCH /api/v1/admin/services/{{serviceId}}` | Admin | 200 | 2 |
| 111 | Buat tagihan untuk User | `POST /api/v1/admin/bills` | Admin | 201 | 3 |
| 112 | Tagihan untuk non-penyewa ditolak | `POST /api/v1/admin/bills` | Admin | 409 | 3 |
| 113 | Tagihan saya | `GET /api/v1/bills/me` | User | 200 | 3 |
| 114 | Bayar tagihan | `POST /api/v1/payments/service-bills/{{billId}}` | User | 201 | 4 |
| 115 | Bayar ulang saat menunggu verifikasi ditolak | `POST /api/v1/payments/service-bills/{{billId}}` | User | 409 | 3 |
| 116 | Batalkan tagihan yang menunggu verifikasi ditolak | `PATCH /api/v1/admin/bills/{{billId}}/cancel` | Admin | 409 | 3 |
| 117 | Setujui pembayaran tagihan | `PATCH /api/v1/admin/payments/{{billPaymentId}}/decision` | Admin | 200 | 2 |
| 118 | Tagihan menjadi lunas | `GET /api/v1/bills/me` | User | 200 | 3 |
| 119 | Buat tagihan kedua | `POST /api/v1/admin/bills` | Admin | 201 | 2 |
| 120 | Batalkan tagihan kedua | `PATCH /api/v1/admin/bills/{{bill2Id}}/cancel` | Admin | 200 | 3 |
| 121 | Daftar tagihan (admin) | `GET /api/v1/admin/bills` | Admin | 200 | 3 |

#### 09 Pengaduan

Pengaduan, catatan internal/terlihat, transisi tanpa reopen (SRS Modul 9).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 122 | Buat pengaduan (dengan lampiran) | `POST /api/v1/complaints` | User | 201 | 3 |
| 123 | Judul terlalu pendek ditolak | `POST /api/v1/complaints` | User | 400 | 3 |
| 124 | Pengaduan oleh non-penyewa ditolak (User3) | `POST /api/v1/complaints` | User3 | 403 | 3 |
| 125 | Pengaduan saya | `GET /api/v1/complaints/me` | User | 200 | 3 |
| 126 | Daftar pengaduan (admin) | `GET /api/v1/admin/complaints` | Admin | 200 | 3 |
| 127 | Proses pengaduan + catatan untuk penyewa | `PATCH /api/v1/admin/complaints/{{complaintId}}` | Admin | 200 | 3 |
| 128 | Tambah catatan internal | `PATCH /api/v1/admin/complaints/{{complaintId}}` | Admin | 200 | 2 |
| 129 | Penyewa hanya melihat catatan non-internal | `GET /api/v1/complaints/me` | User | 200 | 4 |
| 130 | Selesaikan pengaduan | `PATCH /api/v1/admin/complaints/{{complaintId}}` | Admin | 200 | 3 |
| 131 | Buka kembali pengaduan ditolak | `PATCH /api/v1/admin/complaints/{{complaintId}}` | Admin | 409 | 3 |
| 132 | Lampiran oleh pemilik | `GET {{complaintAttachmentUrl}}` | User | 200 | 2 |
| 133 | Lampiran oleh pengguna lain ditolak (IDOR) | `GET {{complaintAttachmentUrl}}` | User2 | 403 | 3 |

#### 10 Notifikasi

Notifikasi portal dan penanda baca (BR-20).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 134 | Notifikasi saya | `GET /api/v1/notifications/me` | User | 200 | 3 |
| 135 | Tandai satu notifikasi dibaca | `PATCH /api/v1/notifications/{{notificationId}}/read` | User | 200 | 3 |
| 136 | Tandai notifikasi milik orang lain ditolak | `PATCH /api/v1/notifications/{{notificationId}}/read` | User2 | 404 | 3 |
| 137 | Tandai semua dibaca | `PATCH /api/v1/notifications/read-all` | User | 200 | 3 |
| 138 | Tidak ada notifikasi belum dibaca | `GET /api/v1/notifications/me?…` | User | 200 | 3 |

#### 11 Dashboard, Laporan, Audit

Dashboard admin, laporan, ekspor CSV/PDF, audit log (SRS Modul 10, K-14).

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 139 | Dashboard admin | `GET /api/v1/admin/dashboard` | Admin | 200 | 4 |
| 140 | Dashboard oleh User ditolak | `GET /api/v1/admin/dashboard` | User | 403 | 3 |
| 141 | Laporan transaksi | `GET /api/v1/admin/reports?…` | Admin | 200 | 3 |
| 142 | Laporan sewa menandai sewa manual | `GET /api/v1/admin/reports?…` | Admin | 200 | 3 |
| 143 | Laporan refund menyamarkan nomor tujuan | `GET /api/v1/admin/reports?…` | Admin | 200 | 3 |
| 144 | Ekspor laporan CSV | `GET /api/v1/admin/reports/export?…` | Admin | 200 | 3 |
| 145 | Ekspor laporan PDF | `GET /api/v1/admin/reports/export?…` | Admin | 200 | 3 |
| 146 | Audit log pembayaran | `GET /api/v1/admin/audit-logs?…` | Admin | 200 | 4 |
| 147 | Audit log oleh User ditolak | `GET /api/v1/admin/audit-logs` | User | 403 | 3 |

#### 12 Keamanan & Logout

Token tidak valid, sanitasi masukan (SQL injection, operator injection, XSS), header keamanan, path traversal, logout, dan akses tanpa token (NFR-01, NFR-02). Logout dijalankan sebelum uji tanpa token agar cookie jar Postman kosong.

| No | Skenario | Request | Akses | Status | Asersi |
| -- | -------- | ------- | ----- | ------ | ------ |
| 148 | Lampiran palsu (magic bytes) ditolak | `POST /api/v1/complaints` | User | 400 | 3 |
| 149 | Token tidak valid ditolak | `GET /api/v1/auth/me` | Token tidak valid | 401 | 3 |
| 150 | SQL injection: kata kunci pencarian diperlakukan sebagai teks | `GET /api/v1/admin/users?…` | Admin | 200 | 3 |
| 151 | SQL injection: parameter ID ditolak validasi | `GET /api/v1/public/rooms/1%27%20OR%20%271%27%3D%271` | – | 400 | 3 |
| 152 | SQL injection: filter enum ditolak validasi | `GET /api/v1/admin/payments?…` | Admin | 400 | 3 |
| 153 | SQL injection: password login tidak melewati autentikasi | `POST /api/v1/auth/login` | – | 401 | 3 |
| 154 | Operator injection: objek di field email ditolak | `POST /api/v1/auth/login` | – | 400 | 3 |
| 155 | XSS: tag script di registrasi ditolak | `POST /api/v1/auth/register` | – | 400 | 3 |
| 156 | XSS: atribut event di judul pengaduan ditolak | `POST /api/v1/complaints` | User | 400 | 3 |
| 157 | XSS: catatan admin berisi tautan javascript ditolak | `PATCH /api/v1/admin/complaints/{{complaintId}}` | Admin | 400 | 3 |
| 158 | XSS: payload di query pencarian ditolak | `GET /api/v1/admin/users?…` | Admin | 400 | 3 |
| 159 | XSS: tanda &lt; biasa tetap diterima | `POST /api/v1/complaints` | User | 201 | 2 |
| 160 | Header keamanan respons API | `GET /api/v1/public/rooms` | – | 200 | 6 |
| 161 | Path traversal berkas privat ditolak | `GET /api/v1/files/identities/..%2F..%2F.env` | Admin | 400 | 3 |
| 162 | Path traversal foto publik ditolak | `GET /storage/rooms/..%2F..%2Fprivate%2Fidentities%2F.gitkeep` | – | 404 | 1 |
| 163 | Logout User | `POST /api/v1/auth/logout` | User | 200 | 3 |
| 164 | Tanpa token ditolak | `GET /api/v1/payments/me` | – | 401 | 3 |
| 165 | Berkas privat tanpa token ditolak | `GET {{identityFileUrl}}` | – | 401 | 3 |
| 166 | Endpoint admin tanpa token ditolak | `GET /api/v1/admin/dashboard` | – | 401 | 3 |
