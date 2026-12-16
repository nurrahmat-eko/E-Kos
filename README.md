# Dokumen Perencanaan & Desain Sistem (E-Kos)

**Mata Kuliah:** Pemrograman Web Dinamis

**Nama Kelompok:** Ngawiters

**Topik Proyek:** E-Kos (Sistem Informasi Penyewaan dan Pengelolaan Kos)

## 1. Identitas Kelompok

- **Ketua:** Muchsin Hidayat Julianto - 2400018234 (Back End + Database)

- **Anggota 1:** Dimas Pratama Anugraha - 2400018215 (Back End + Database)

- **Anggota 2:** Nurrahmat Eko Nugroho - 2400018200 (Front End + Desain UI/UX)

- **Anggota 3:** Rafi Satya Prayoga - 2400018208 (Front End + Desain UI/UX)

## 2. Rancangan Aplikasi Web

**Judul Aplikasi:** E-Kos

**Tagline:** Cari Kos, Pesan Mudah, Tinggal Nyaman.

**Deskripsi Singkat:** E-Kos adalah aplikasi web untuk mengelola penyewaan dan operasional satu lokasi kos milik satu pemilik. Arsitekturnya memisahkan _backend_ (REST API) dan _frontend_. Calon penyewa mendaftar, mengunggah dokumen identitas untuk diverifikasi admin, lalu memilih kamar yang sedang Tersedia dan langsung menyewanya tanpa booking. Pembayaran pada MVP berupa **simulasi** dengan unggah bukti bayar yang diverifikasi admin. Selama pembayaran menunggu keputusan, kamar dikunci agar tidak tersewa ganda, dan pengguna boleh membatalkan pembayarannya sendiri. Setelah pembayaran disetujui, sewa menjadi Aktif dan bukti transaksi terbit otomatis. Penyewa dapat memantau masa sewa, memperpanjang, membayar tagihan layanan tambahan, mengajukan refund, dan membuat pengaduan. Admin juga dapat mencatat sewa manual untuk penghuni di luar aplikasi, dan memantau seluruh aktivitas melalui dashboard, laporan, dan audit log.

**Dokumen Acuan** (folder [`docs/`](docs/)):

| Dokumen                                                            | Isi                                                                                      |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [PRD](docs/e_kos_product_requirements_document_prd.md)             | Kebutuhan produk, aturan bisnis BR-01 s.d. BR-21, status dan transisi, keputusan terbuka |
| [SRS](docs/e_kos_software_requirements_specification_srs.md)       | Spesifikasi fungsional per modul, batas validasi, scheduled jobs, NFR                    |
| [SDD Backend](docs/e_kos_software_design_document_sdd_backend.md)  | Arsitektur, skema Prisma, keamanan, transaksi atomik, kontrak REST API                   |
| [Prompt Eksekusi Backend](docs/e_kos_backend_execution_prompts.md) | Tahapan implementasi backend dan kontrak uji Postman                                     |

**Stack Teknologi:**

- **Frontend:** React + JavaScript, CSS, Vite.

- **Backend:** Node.js 24 LTS (≥ 24.22.1), Express.js 5 (REST API `/api/v1`), JWT di _HttpOnly cookie_, Zod (validasi), Multer (unggah berkas), Pino (logging), node-cron (pekerjaan terjadwal).

- **Basis Data:** PostgreSQL (≥ 15) dengan Prisma ORM 7.

- **Zona waktu & mata uang:** tunggal `Asia/Jakarta` (WIB), Rupiah disimpan sebagai bilangan bulat.

## 3. Hak Akses Pengguna

Basis data hanya menyimpan dua nilai `role`, yaitu `ADMIN` dan `USER`. Peran **Penyewa** tidak disimpan sebagai kolom, melainkan diturunkan dari keberadaan sewa (`Lease`) berstatus `ACTIVE`. Akun `USER` tanpa sewa aktif disebut **calon penyewa**, termasuk mantan penyewa yang sewanya sudah Berakhir atau Dibatalkan.

| Fitur                                                         | Pengunjung | Calon Penyewa                                           | Penyewa                            | Admin                    |
| ------------------------------------------------------------- | ---------- | ------------------------------------------------------- | ---------------------------------- | ------------------------ |
| Melihat informasi kos, kamar, harga, dan peraturan            | Ya         | Ya                                                      | Ya                                 | Ya                       |
| Registrasi dan login                                          | Ya         | Ya                                                      | Ya                                 | Ya                       |
| Mengunggah identitas                                          | Tidak      | Ya                                                      | Hanya jika admin meminta pembaruan | Memeriksa                |
| Memilih kamar dan menyewa                                     | Tidak      | Ya, setelah identitas Disetujui                         | Tidak (satu sewa aktif)            | Membuat sewa manual      |
| Simulasi pembayaran dan unggah bukti                          | Tidak      | Ya (sewa awal; tagihan belum lunas bagi mantan penyewa) | Ya (perpanjangan dan tagihan)      | Memverifikasi            |
| Membatalkan pembayaran yang masih Menunggu Verifikasi         | Tidak      | Ya, milik sendiri                                       | Ya, milik sendiri                  | Tidak                    |
| Melihat transaksi dan bukti pribadi                           | Tidak      | Ya, milik sendiri (hanya baca)                          | Ya                                 | Ya                       |
| Mengajukan refund                                             | Tidak      | Tidak (hanya baca status terdahulu)                     | Ya                                 | Memproses                |
| Mengajukan pengaduan                                          | Tidak      | Tidak (hanya baca riwayat terdahulu)                    | Ya                                 | Menindaklanjuti          |
| Memperpanjang sewa                                            | Tidak      | Tidak                                                   | Ya                                 | Memverifikasi pembayaran |
| Mengelola kamar, harga, diskon, dan peraturan                 | Tidak      | Tidak                                                   | Tidak                              | Ya                       |
| Mengelola tagihan layanan tambahan                            | Tidak      | Melihat riwayat; membayar jika belum lunas              | Melihat dan membayar               | Ya                       |
| Mengelola pengguna (lihat, reset password, nonaktif/aktifkan) | Tidak      | Tidak                                                   | Tidak                              | Ya                       |
| Dashboard, laporan, dan audit log                             | Tidak      | Tidak                                                   | Tidak                              | Ya                       |

Setiap pengguna hanya boleh melihat data miliknya sendiri. Seluruh pemeriksaan hak akses dilakukan di sisi server (middleware Express), termasuk akses berkas privat seperti dokumen identitas dan bukti bayar.

## 4. Desain Basis Data (ERD)

Skema lengkap (kolom, tipe, enum, dan index) ada di [SDD Backend Bagian 2](docs/e_kos_software_design_document_sdd_backend.md) dan diimplementasikan di `backend/prisma/schema.prisma`. Bagian ini merangkum relasinya.

**Konvensi:**

- Primary key `UUID` untuk mengurangi risiko enumerasi ID (IDOR).
- Nominal uang bertipe `Int` (Rupiah bulat, tanpa desimal).
- Tanggal kalender sewa (`start_date`, `anchor_date`, `end_date`, `due_date`) bertipe `DATE` WIB. Waktu peristiwa bertipe `TIMESTAMPTZ`.
- Tanggal akhir sewa dihitung dari `anchor_date` + `accumulated_months` bulan kalender. Contoh: 31 Januari + 2 bulan = 31 Maret.
- Tabel `payment_transactions`, `refund_requests`, `identity_documents`, dan `audit_logs` tidak pernah dihapus (_append-only_).

**Skema Relasi:**

- **users** (1) ---- (0..1) **tenant_profiles** _(satu akun memiliki satu profil penyewa)_
- **users** (1) ---- (M) **identity_documents** _(riwayat unggahan identitas; satu baris `is_current`)_
- **room_types** (1) ---- (M) **rooms** _(satu tipe menaungi banyak kamar)_
- **room_types** (1) ---- (0..1) **rental_prices** _(satu harga bulanan per tipe kamar)_
- **users** (1) ---- (M) **leases** dan **rooms** (1) ---- (M) **leases** _(riwayat sewa; maksimal satu `ACTIVE` per pengguna dan per kamar)_
- **leases** (1) ---- (M) **lease_renewals** _(riwayat perpanjangan)_
- **users** (1) ---- (M) **payment_transactions** _(setiap percobaan pembayaran adalah transaksi tersendiri)_
- **rooms**, **leases**, **service_bills** (1) ---- (M) **payment_transactions** _(objek pembayaran: sewa awal, perpanjangan, atau tagihan)_
- **payment_transactions** (1) ---- (0..1) **transaction_receipts**, **rule_acknowledgments**, **lease_renewals**
- **payment_transactions** (1) ---- (M) **refund_requests** _(maksimal 2 percobaan per transaksi)_
- **house_rules** (1) ---- (M) **rule_acknowledgments** _(versi peraturan yang disetujui saat membayar)_
- **additional_services** (1) ---- (M) **service_bills** dan **leases** (1) ---- (M) **service_bills**
- **leases** (1) ---- (M) **complaints** dan **complaints** (1) ---- (M) **complaint_notes**
- **users** (1) ---- (M) **notifications**
- **users** (0..1) ---- (M) **audit_logs** _(pelaku kosong jika aksi dilakukan sistem/cron)_
- **discounts** berdiri sendiri _(persentase diskon per durasi 6 dan 12 bulan)_

**Diagram ERD:**

```mermaid
erDiagram
    USERS ||--o| TENANT_PROFILES : "memiliki"
    USERS ||--o{ IDENTITY_DOCUMENTS : "mengunggah"
    USERS ||--o{ LEASES : "menyewa"
    USERS ||--o{ PAYMENT_TRANSACTIONS : "membayar"
    USERS ||--o{ REFUND_REQUESTS : "mengajukan"
    USERS ||--o{ SERVICE_BILLS : "ditagih"
    USERS ||--o{ COMPLAINTS : "membuat"
    USERS ||--o{ RULE_ACKNOWLEDGMENTS : "menyetujui"
    USERS ||--o{ NOTIFICATIONS : "menerima"
    USERS |o--o{ AUDIT_LOGS : "pelaku aksi"

    ROOM_TYPES ||--o{ ROOMS : "mengelompokkan"
    ROOM_TYPES ||--o| RENTAL_PRICES : "memiliki harga"
    ROOMS ||--o{ LEASES : "disewa melalui"
    ROOMS |o--o{ PAYMENT_TRANSACTIONS : "dipilih pada sewa awal"

    LEASES ||--o{ LEASE_RENEWALS : "diperpanjang"
    LEASES |o--o{ PAYMENT_TRANSACTIONS : "dibayar melalui"
    LEASES ||--o{ SERVICE_BILLS : "terkait"
    LEASES ||--o{ COMPLAINTS : "terkait"

    PAYMENT_TRANSACTIONS ||--o| TRANSACTION_RECEIPTS : "menghasilkan"
    PAYMENT_TRANSACTIONS ||--o| RULE_ACKNOWLEDGMENTS : "disertai"
    PAYMENT_TRANSACTIONS ||--o| LEASE_RENEWALS : "membayar perpanjangan"
    PAYMENT_TRANSACTIONS ||--o{ REFUND_REQUESTS : "menjadi dasar"

    HOUSE_RULES ||--o{ RULE_ACKNOWLEDGMENTS : "disetujui pada"
    ADDITIONAL_SERVICES ||--o{ SERVICE_BILLS : "ditagihkan"
    SERVICE_BILLS |o--o{ PAYMENT_TRANSACTIONS : "dibayar melalui"
    COMPLAINTS ||--o{ COMPLAINT_NOTES : "memiliki catatan"

    DISCOUNTS
```

**Ringkasan Tabel:**

| Tabel                  | Kolom kunci                                                                                                                                                                                                                  | Constraint penting                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `users`                | `name`, `email`, `password_hash`, `role` (`ADMIN`/`USER`), `status` (`ACTIVE`/`INACTIVE`), `must_change_password`, `token_version`                                                                                           | `email` unik                                                                                      |
| `tenant_profiles`      | `user_id`, `full_name`, `phone_number`                                                                                                                                                                                       | 1:1 dengan `users`                                                                                |
| `identity_documents`   | `user_id`, `id_number`, `file_path`, `status`, `reason`, `fix_instruction`, `version`, `is_current`, `verified_by`, `verified_at`                                                                                            | Index `id_number` untuk deteksi BR-11                                                             |
| `room_types`           | `name`, `description`, `facilities`                                                                                                                                                                                          | `name` unik                                                                                       |
| `rooms`                | `room_type_id`, `room_number`, `photos`, `status`                                                                                                                                                                            | `room_number` unik                                                                                |
| `rental_prices`        | `room_type_id`, `monthly_price`                                                                                                                                                                                              | 1:1 dengan `room_types`                                                                           |
| `discounts`            | `duration_months` (6/12), `discount_percent`                                                                                                                                                                                 | `duration_months` unik                                                                            |
| `house_rules`          | `version`, `content`                                                                                                                                                                                                         | `version` unik                                                                                    |
| `rule_acknowledgments` | `user_id`, `house_rule_id`, `payment_transaction_id`, `acknowledged_at`                                                                                                                                                      | 1:1 dengan transaksi                                                                              |
| `leases`               | `user_id`, `room_id`, `start_date`, `anchor_date`, `accumulated_months`, `end_date`, `status`, `is_manual`, `created_by`                                                                                                     | Partial unique: 1 `ACTIVE` per pengguna dan per kamar                                             |
| `lease_renewals`       | `lease_id`, `payment_transaction_id`, `duration_months`, `previous_end_date`, `new_end_date`, `is_refunded`                                                                                                                  | 1:1 dengan transaksi                                                                              |
| `payment_transactions` | `transaction_code`, `user_id`, `type`, `room_id`, `lease_id`, `service_bill_id`, `duration_months`, `amount`, `payment_method`, `proof_file_path`, `status`, `rejection_reason`, `is_simulation`, `decided_by`, `decided_at` | Partial unique: 1 `INITIAL_RENT` pending per kamar dan per pengguna, 1 `RENEWAL` pending per sewa |
| `transaction_receipts` | `payment_transaction_id`, `receipt_number`, `summary_snapshot`                                                                                                                                                               | `receipt_number` unik                                                                             |
| `refund_requests`      | `payment_transaction_id`, `user_id`, `attempt_number` (1/2), `reason`, `destination_type`, `destination_number`, `destination_account_name`, `amount`, `status`, `decision_reason`                                           | Unik (`payment_transaction_id`, `attempt_number`)                                                 |
| `additional_services`  | `name`, `default_price`, `billing_cycle`, `is_mandatory`, `is_active`                                                                                                                                                        | `name` unik                                                                                       |
| `service_bills`        | `lease_id`, `user_id`, `additional_service_id`, `period_label`, `amount`, `due_date`, `status`, `cancel_reason`                                                                                                              | Index (`status`, `due_date`)                                                                      |
| `complaints`           | `lease_id`, `user_id`, `title`, `description`, `attachment_path`, `status`, `resolved_at`                                                                                                                                    | –                                                                                                 |
| `complaint_notes`      | `complaint_id`, `author_id`, `note`, `is_internal`                                                                                                                                                                           | –                                                                                                 |
| `notifications`        | `user_id`, `type`, `title`, `message`, `reference_id`, `is_read`                                                                                                                                                             | Index (`user_id`, `is_read`, `created_at`)                                                        |
| `audit_logs`           | `actor_id` (null untuk sistem), `action`, `entity_type`, `entity_id`, `metadata`                                                                                                                                             | Tidak menyimpan password maupun nomor rekening refund                                             |

**Status Utama:**

| Objek      | Status                                                                                 |
| ---------- | -------------------------------------------------------------------------------------- |
| Identitas  | `NOT_UPLOADED`, `PENDING_VERIFICATION`, `NEEDS_REVISION`, `APPROVED`, `REJECTED_FINAL` |
| Kamar      | `AVAILABLE`, `LOCKED`, `OCCUPIED`, `MAINTENANCE`                                       |
| Sewa       | `ACTIVE`, `ENDED`, `CANCELLED`                                                         |
| Pembayaran | `PENDING_VERIFICATION`, `APPROVED`, `REJECTED`, `CANCELLED`                            |
| Refund     | `PENDING_REVIEW`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `COMPLETED`                  |
| Tagihan    | `UNPAID`, `OVERDUE`, `PENDING_VERIFICATION`, `PAID`, `CANCELLED`                       |
| Pengaduan  | `SUBMITTED`, `IN_PROGRESS`, `RESOLVED`                                                 |

Aturan transisinya ada di PRD Bagian 7.2 dan SRS Bagian 4.

## 5. Arsitektur Backend

Backend memakai _layered architecture_ berbasis modul (SDD Bagian 1). Setiap modul di `src/modules/<modul>/` berisi empat berkas:

| Berkas                  | Tanggung jawab                                                                   |
| ----------------------- | -------------------------------------------------------------------------------- |
| `<modul>.route.js`      | Endpoint dan rantai middleware (autentikasi, RBAC, rate limit, upload, validasi) |
| `<modul>.controller.js` | Membaca request tervalidasi, memanggil service, mengirim respons standar         |
| `<modul>.service.js`    | Aturan bisnis, transaksi atomik, AuditLog, dan notifikasi                        |
| `<modul>.schema.js`     | Skema Zod. Angka batas validasi mengikuti SRS dan hanya ditulis di sini          |

**Keamanan utama:**

- Satu token JWT berlaku 24 jam di cookie `ekos_token` (`httpOnly`, `sameSite`, `secure` di produksi). Header `Authorization: Bearer` juga didukung untuk pengujian API.
- Sesi dicabut seketika lewat `token_version` saat admin mereset password atau menonaktifkan akun.
- Pengguna yang password-nya direset admin wajib menggantinya sebelum mengakses fitur lain.
- Berkas privat (identitas, bukti bayar, lampiran pengaduan) disimpan di luar folder statis dan hanya bisa diunduh pemiliknya atau admin.
- Unggahan dibatasi JPG/PNG/PDF maksimal 5 MB dan diperiksa _magic bytes_-nya.
- Penguncian kamar memakai `SELECT ... FOR UPDATE` dan partial unique index, sehingga dua pembayaran bersamaan untuk kamar yang sama hanya satu yang berhasil.
- Log Pino menyensor password, token, cookie, dan nomor tujuan refund.
- Redis opsional untuk rate limit bersama dan cache katalog publik; API tetap berjalan tanpa Redis (lihat Bagian 8).
- Bebas SQL injection: semua query lewat Prisma dengan parameter terikat. Query mentah hanya `$queryRaw` _tagged template_ untuk `SELECT ... FOR UPDATE`, tanpa `$queryRawUnsafe`. Input divalidasi Zod sehingga objek operator (misal `{ "contains": "@" }`) tidak bisa menyusup ke filter.
- Penjaga XSS: teks di body dan query yang berisi tag HTML ditolak `400 VALIDATION_ERROR` (password dikecualikan), respons selalu JSON dengan header Helmet (`nosniff`, CSP), dan ekspor CSV menetralkan _formula injection_.

**Pekerjaan terjadwal** (setiap hari 00:00 WIB): mengakhiri sewa yang lewat tanggal akhir (kecuali ada perpanjangan yang menunggu verifikasi), menandai tagihan terlambat, dan membuat pengingat masa sewa H-7 dan H-3.

**Daftar Endpoint Final** (base path `/api/v1`; desain di SDD Bagian 5.2):

| Modul               | Endpoint                                                                                                                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sistem              | `GET /health` (di luar `/api/v1`), `GET /storage/rooms/:filename` (foto kamar publik)                                                                                                                                                                                           |
| Autentikasi         | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`                                                                                                                                                                    |
| Pengguna (admin)    | `GET /admin/users`, `POST /admin/users/:id/reset-password`, `PATCH /admin/users/:id/status`                                                                                                                                                                                     |
| Katalog & kamar     | `GET /public/rooms`, `GET /public/rooms/:id`, `GET /public/house-rules/latest`, `GET/POST /admin/room-types`, `PATCH /admin/room-types/:id`, `POST /admin/rooms`, `PATCH /admin/rooms/:id`, `PUT /admin/pricing/:roomTypeId`, `PUT /admin/discounts`, `POST /admin/house-rules` |
| Identitas           | `GET /identity/me`, `POST /identity`, `GET /admin/identities`, `PATCH /admin/identities/:id/decision`                                                                                                                                                                           |
| Pembayaran          | `POST /payments/initial-rent`, `POST /payments/renewal`, `POST /payments/service-bills/:billId`, `POST /payments/:id/cancel`, `GET /payments/me`, `GET /payments/:id/receipt`, `GET /admin/payments`, `PATCH /admin/payments/:id/decision`                                      |
| Sewa                | `GET /leases/me`, `GET /admin/leases`, `POST /admin/leases/manual`                                                                                                                                                                                                              |
| Refund              | `POST /refunds`, `GET /refunds/me`, `GET /admin/refunds`, `GET /admin/refunds/:id`, `PATCH /admin/refunds/:id/status`                                                                                                                                                           |
| Layanan & tagihan   | `GET/POST /admin/services`, `PATCH /admin/services/:id`, `GET/POST /admin/bills`, `PATCH /admin/bills/:id/cancel`, `GET /bills/me`                                                                                                                                              |
| Pengaduan           | `POST /complaints`, `GET /complaints/me`, `GET /admin/complaints`, `PATCH /admin/complaints/:id`                                                                                                                                                                                |
| Berkas privat       | `GET /files/:category/:filename`                                                                                                                                                                                                                                                |
| Notifikasi          | `GET /notifications/me`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`                                                                                                                                                                                       |
| Dashboard & laporan | `GET /admin/dashboard`, `GET /admin/reports`, `GET /admin/reports/export`, `GET /admin/audit-logs`                                                                                                                                                                              |

Total 58 endpoint di `/api/v1`. Field request/respons dan kode error per endpoint ada di Kontrak API Tambahan (Prompt Eksekusi Backend Bagian 4).

Format respons sukses: `{ success: true, message, data, meta }`. Format error: `{ success: false, error: { code, message, details } }`.

## 6. Menjalankan Backend

> Status: backend selesai (Tahap 0 s.d. 17). Seluruh modul PRD/SRS, pekerjaan terjadwal, integration test, artefak deploy, dan koleksi Postman final sudah tersedia. Uji terakhir: 68 unit/integration test dan 166 request Newman (515 asersi) lulus.

**Prasyarat:** Node.js 24 LTS (≥ 24.22.1) dan PostgreSQL ≥ 15.

```powershell
cd backend
npm install
copy .env.example .env      # lalu isi DATABASE_URL, JWT_SECRET (min. 32 karakter), dan akun seed admin
npx prisma migrate dev      # membuat tabel dan partial unique index
npx prisma db seed          # admin pertama, peraturan versi 1, diskon default
npm run dev                 # http://localhost:4000
```

Cek server: buka `http://localhost:4000/health`, hasilnya harus `{"status":"ok", ...}`.

**Variabel lingkungan wajib** (SDD Bagian 7.1): `NODE_ENV`, `PORT`, `TZ`, `DATABASE_URL`, `FRONTEND_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `STORAGE_ROOT`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`. Variabel tambahan (rate limit, cron, proxy, cookie) dijelaskan di Prompt Eksekusi Backend Bagian 3.5.

**Pemulihan admin:** jika satu-satunya admin lupa password, jalankan `npm run admin:recover -- --email <email-admin>` dari server untuk mendapatkan password sementara.

**Perintah lain:** `npm run jobs:run` (menjalankan ketiga job terjadwal sekali), `npm run start:prod` (migrate deploy lalu server, untuk produksi).

## 7. Pengujian

**Unit dan integration test** (`node:test` + `supertest`). Integration test memakai database terpisah dari `.env.test` (salin dari `.env.test.example`):

```powershell
npm run test:unit         # unit test, tanpa database
npm run test:db:reset     # reset + seed database uji (ekos_test)
npm test                  # unit + integration (race condition, tanggal WIB, IDOR, refund)
```

**Pengujian API (Postman/Newman).** Dokumentasi lengkap (prasyarat, variabel, alur folder, uji SQL injection/XSS, daftar 166 skenario) ada di [Dokumentasi Pengujian API](docs/e_kos_backend_postman_testing.md).

Koleksi uji ada di `backend/postman/`:

| Berkas                                 | Isi                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `E-Kos.postman_collection.json`        | 13 folder berurutan (`00 Health` s.d. `12 Keamanan & Logout`), 166 request dengan skrip uji dan deskripsi |
| `E-Kos.local.postman_environment.json` | `baseUrl`, akun admin seed, password akun uji, dan variabel yang diisi otomatis saat run                  |
| `fixtures/`                            | `sample.png`, `sample.pdf`, dan `fake.png` (berkas teks berekstensi .png untuk uji _magic bytes_)         |

Langkah menjalankan:

1. Jalankan server dengan database yang sudah di-migrate dan di-seed.
2. Di `.env`, naikkan `API_RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, dan `UPLOAD_RATE_LIMIT_MAX` (misal `1000`). Satu run koleksi memakai lebih dari 10 request login/register dan lebih dari 120 request per menit.
3. Pastikan `adminEmail` dan `adminPassword` di environment sama dengan `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` di `.env`.
4. **Postman app:** import kedua berkas JSON, atur _Settings > General > Working directory_ ke folder `backend/postman`, pilih environment **E-Kos Local**, lalu jalankan koleksi lewat _Collection Runner_.
5. **Newman (CLI)**, dari folder `backend/`:

   ```powershell
   npm run test:api          # reporter cli
   npm run test:api:report   # cli + laporan JSON di postman/reports/ (tidak di-commit)
   ```

Folder saling bergantung, jadi selalu jalankan dari `00`. Akun, nomor kamar, dan nama layanan dibuat unik per run, sehingga koleksi bisa diulang tanpa mereset database.

## 8. Deploy

Penyedia hosting belum diputuskan (PRD K-12). Artefak di `backend/` (`Dockerfile`, `docker-compose.yml`, `.dockerignore`) bisa dipakai di VPS mana pun atau platform yang menjalankan container. Tanpa Docker, server cukup memakai Node.js 24 LTS (≥ 24.22.1), PostgreSQL 16, dan perintah `npm ci --omit=dev` lalu `npm run start:prod` (menjalankan `prisma migrate deploy`, lalu server).

**Variabel lingkungan produksi:**

| Variabel                | Wajib     | Nilai produksi                                           | Keterangan                                                                                 |
| ----------------------- | --------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `NODE_ENV`              | Ya        | `production`                                             | Mengaktifkan cookie `Secure` dan level log `info`                                          |
| `PORT`                  | Tidak     | `4000`                                                   | Port HTTP di dalam container/server                                                        |
| `TZ`                    | Ya        | `Asia/Jakarta`                                           | Zona waktu WIB                                                                             |
| `DATABASE_URL`          | Ya        | `postgresql://user:pass@host:5432/ekos_db?schema=public` | Di Docker Compose dirakit otomatis dari `POSTGRES_*`                                       |
| `FRONTEND_URL`          | Ya        | `https://kos.example.com`                                | Origin CORS. Beberapa origin dipisah koma                                                  |
| `JWT_SECRET`            | Ya        | string acak ≥ 32 karakter                                | Rahasia; jangan pakai nilai contoh                                                         |
| `JWT_EXPIRES_IN`        | Tidak     | `24h`                                                    | Masa berlaku sesi                                                                          |
| `BCRYPT_ROUNDS`         | Tidak     | `10` atau lebih                                          | Biaya hashing password                                                                     |
| `STORAGE_ROOT`          | Ya        | path di disk persisten                                   | Di Docker: `/app/storage` (volume `storage`)                                               |
| `API_RATE_LIMIT_MAX`    | Tidak     | `120`                                                    | Request per menit per IP                                                                   |
| `AUTH_RATE_LIMIT_MAX`   | Tidak     | `10`                                                     | Login/register per 15 menit per IP                                                         |
| `UPLOAD_RATE_LIMIT_MAX` | Tidak     | `30`                                                     | Unggahan per 15 menit per IP                                                               |
| `CRON_ENABLED`          | Tidak     | `true`                                                   | Hanya satu instance yang boleh `true` jika API dijalankan lebih dari satu                  |
| `TRUST_PROXY`           | Tidak     | `0` tanpa proxy, `1` di belakang satu reverse proxy      | Wajib benar agar rate limit membaca IP klien, bukan IP proxy                               |
| `COOKIE_SAMESITE`       | Tidak     | `lax`                                                    | Lihat catatan Frontend beda domain di bawah                                                |
| `REDIS_URL`             | Tidak     | `redis://host:6379`                                      | Rate limit bersama + cache katalog. Kosong = tanpa Redis. Diisi otomatis di Docker Compose |
| `CACHE_TTL_SECONDS`     | Tidak     | `300`                                                    | Umur maksimum cache katalog jika penghapusan cache gagal                                   |
| `SEED_ADMIN_EMAIL`      | Saat seed | email admin pertama                                      | Hanya dibaca `npm run db:seed`                                                             |
| `SEED_ADMIN_PASSWORD`   | Saat seed | password kuat                                            | Ganti setelah login pertama; hapus dari environment setelah seed                           |

Docker Compose memakai berkas `backend/.env.docker` (salin dari `.env.docker.example`). Selain variabel di atas, berkas ini berisi `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, dan `API_PORT` (port di host).

**Langkah Docker Compose** (dari folder `backend/`):

```powershell
copy .env.docker.example .env.docker               # isi POSTGRES_PASSWORD, JWT_SECRET, FRONTEND_URL, akun seed
docker compose --env-file .env.docker up -d --build # build image, jalankan postgres:16 + redis + api, migrate deploy otomatis
docker compose --env-file .env.docker ps            # api harus berstatus healthy
curl http://localhost:4000/health                   # {"status":"ok","db":"up","redis":"up"}
docker compose --env-file .env.docker exec api npm run db:seed   # sekali saja: admin pertama, peraturan v1, diskon default
docker compose --env-file .env.docker logs -f api   # log JSON Pino
```

Pembaruan versi: `git pull` lalu ulangi `up -d --build`; migrasi baru dijalankan saat container start. Container menerima `SIGTERM` dan menutup server secara tertib (cron berhenti, request berjalan diselesaikan, koneksi database ditutup, paksa keluar setelah 10 detik).

**Disk persisten wajib untuk storage.** Dokumen identitas, bukti bayar, lampiran pengaduan, dan foto kamar disimpan sebagai berkas di `STORAGE_ROOT`, bukan di database. Di Docker Compose folder ini memakai volume `storage`, dan database memakai volume `pgdata`. Jangan memakai `docker compose down -v` di produksi karena menghapus kedua volume. Di platform container dengan filesystem sementara, pasang _persistent disk/volume_ ke `STORAGE_ROOT`; tanpa itu semua berkas hilang setiap redeploy. Cadangkan volume `storage` bersama dump database.

**Redis (opsional).** Docker Compose menjalankan layanan `redis` (tanpa persistensi, tanpa port ke host). Redis dipakai untuk dua hal saja:

- Hitungan rate limit, sehingga batas berlaku bersama untuk semua instance API dan tidak ter-reset saat restart.
- Cache katalog publik (tipe kamar + harga, diskon, peraturan terbaru). Cache dihapus setelah admin mengubah data itu, dan kedaluwarsa sendiri setelah `CACHE_TTL_SECONDS`. Status kamar, data pengguna, sesi, dan data privat tidak di-cache.

Redis bukan sumber kebenaran. Jika Redis mati, API tetap berjalan: katalog dibaca langsung dari database, request dilayani tanpa rate limit, dan `/health` menampilkan `"redis": "down"` dengan status tetap `200`. Klien tersambung ulang otomatis. `npm run db:seed` juga mengosongkan cache katalog.

**Frontend beda domain.** Jika Frontend dan API berada di _site_ yang sama (misal `kos.example.com` dan `api.kos.example.com`), biarkan `COOKIE_SAMESITE=lax`. Jika _site_-nya berbeda (misal `ekos-fe.example.app` dan `ekos-api.example.net`), browser tidak mengirim cookie `lax` pada request lintas situs, jadi atur `COOKIE_SAMESITE=none`. Nilai `none` otomatis membuat cookie `Secure`, sehingga API wajib diakses lewat HTTPS. Isi `FRONTEND_URL` dengan origin Frontend yang persis (skema + domain + port, tanpa `/` di akhir).

**Pemulihan admin:** jika satu-satunya admin lupa password, jalankan dari server:

```powershell
docker compose --env-file .env.docker exec api npm run admin:recover -- --email <email-admin>   # Docker
npm run admin:recover -- --email <email-admin>                                                 # tanpa Docker
```

Password sementara tampil sekali di terminal dan admin wajib menggantinya saat login.

## 9. Repositori & Inisialisasi Proyek

**Tautan Repositori GitHub:** https://github.com/nurrahmat-eko/E-Kos

Pastikan saya diinvite untuk akses repo (github/gitlab: supriyanto@uad.ac.id)

**Status Setup Lingkungan:**

- Repositori menggunakan format _Monorepo_ dengan folder `backend`, `frontend`, dan `docs`.

- _Backend_ menggunakan Node.js + Express.js, terhubung ke PostgreSQL melalui Prisma ORM.

- _Frontend_ diinisialisasi menggunakan React dengan _build tool_ Vite dan integrasi CSS.

**Struktur Folder Repositori:**

```
e-kos/
│
├── docs/                                   # PRD, SRS, SDD Backend, Prompt Eksekusi Backend
│
├── backend/                                # Node.js + Express.js (REST API, prefix /api/v1)
│   ├── prisma/
│   │   ├── schema.prisma                   # Skema basis data (SDD Bagian 2)
│   │   ├── migrations/                     # Migrasi, termasuk partial unique index
│   │   └── seed.js                         # Admin awal, peraturan versi 1, diskon default
│   │
│   ├── scripts/                            # CLI pemulihan admin dan menjalankan job manual
│   │
│   ├── storage/
│   │   ├── public/rooms/                   # Foto kamar (disajikan statis)
│   │   └── private/                        # Tidak dapat diakses langsung
│   │       ├── identities/
│   │       ├── payments/
│   │       └── complaints/
│   │
│   ├── src/
│   │   ├── config/                         # env.js (validasi Zod), prisma.js, logger.js, multer.js
│   │   ├── middlewares/                    # auth, rbac, validate, rateLimit, error
│   │   ├── modules/                        # <modul>.route/controller/service/schema.js
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── rooms/
│   │   │   ├── identities/
│   │   │   ├── payments/
│   │   │   ├── leases/
│   │   │   ├── refunds/
│   │   │   ├── bills/
│   │   │   ├── complaints/
│   │   │   ├── notifications/
│   │   │   ├── dashboard/
│   │   │   ├── files/
│   │   │   └── audit/
│   │   ├── jobs/                           # expireLeases, markOverdueBills, leaseReminder
│   │   ├── utils/                          # date, pricing, file, mask, appError
│   │   ├── app.js                          # Setup Express dan middleware global
│   │   └── server.js                       # Entry point dan cron
│   │
│   ├── tests/                              # unit/ dan integration/ (node:test + supertest)
│   ├── postman/                            # Koleksi, environment, dan fixtures uji API
│   ├── prisma.config.js                    # Konfigurasi Prisma 7 (URL database, seed)
│   ├── Dockerfile                          # Image produksi (Node 24 LTS, user non-root)
│   ├── docker-compose.yml                  # postgres:16 + redis + api, volume pgdata dan storage
│   ├── .dockerignore
│   ├── .env.example
│   ├── .env.docker.example                 # Variabel untuk docker-compose.yml
│   ├── .gitignore
│   ├── package.json
│   └── package-lock.json
│
└── frontend/                               # React + Vite (UI)
    ├── public/                             # Aset statis dan dokumen peraturan kos
    │   ├── images/
    │   └── documents/
    │       └── house-rules.pdf
    │
    ├── src/
    │   │
    │   ├── assets/                         # Gambar, ikon, font
    │   │   ├── images/
    │   │   ├── icons/
    │   │   └── fonts/
    │   │
    │   ├── components/                     # Komponen UI reusable
    │   │   ├── ui/
    │   │   ├── layout/
    │   │   └── feedback/
    │   │
    │   ├── features/                       # Logika per fitur (sejajar dengan modul backend)
    │   │   ├── auth/
    │   │   ├── users/
    │   │   ├── kos/
    │   │   ├── rooms/
    │   │   ├── pricing/
    │   │   ├── identity/
    │   │   ├── leases/
    │   │   ├── payments/
    │   │   ├── refunds/
    │   │   ├── receipts/
    │   │   ├── additional-services/
    │   │   ├── service-bills/
    │   │   ├── complaints/
    │   │   ├── notifications/
    │   │   ├── dashboard/
    │   │   ├── reports/
    │   │   └── audit-logs/
    │   │
    │   ├── pages/                          # Halaman per peran pengguna
    │   │   ├── public/
    │   │   ├── auth/
    │   │   ├── prospective-tenant/
    │   │   ├── tenant/
    │   │   └── admin/
    │   │
    │   ├── routes/                         # Definisi rute dan proteksi peran
    │   │   ├── index.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   ├── RoleRoute.jsx
    │   │   └── routePaths.js
    │   │
    │   ├── services/                       # Klien API
    │   │   └── apiClient.js
    │   │
    │   ├── context/                        # State autentikasi
    │   │   └── AuthContext.jsx
    │   │
    │   ├── hooks/                          # Custom hooks
    │   │
    │   ├── constants/                      # Konstanta (status, peran)
    │   │
    │   ├── utils/                          # Fungsi bantu
    │   │
    │   ├── styles/                         # Styling CSS
    │   │
    │   │
    │   ├── tests/                          # Pengujian frontend
    │   │
    │   ├── App.jsx
    │   └── main.jsx
    │
    ├── .env
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    └── vite.config.js

```

## 10. Rencana Pengerjaan dan Pembagian Tugas

| Anggota             | Tanggung Jawab Milestone 1                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Muchsin (BE, Ketua) | Setup monorepo, autentikasi JWT dan middleware role, modul verifikasi identitas, audit log, koordinasi repositori       |
| Dimas (BE)          | Skema Prisma dan migrasi, seeder, CRUD tipe kamar, kamar, harga, dan peraturan, upload file                             |
| Nurrahmat (FE)      | Setup Vite dan css styling, layout dan routing, halaman login dan registrasi, dashboard admin, halaman kelola kamar     |
| Rafi (FE)           | Katalog kamar publik dan detail kamar, formulir identitas dan unggah dokumen, halaman status identitas, kelola pengguna |
