# E-Kos — Software Design Document (SDD) Backend

_Spesifikasi Arsitektur, Basis Data, Keamanan, dan Kontrak REST API · Node.js + Express.js + PostgreSQL + Prisma ORM_

| Informasi              | Keterangan                                                     |
| ---------------------- | -------------------------------------------------------------- |
| Nama Produk            | E-Kos (Backend REST API)                                       |
| Dokumen Acuan          | E-Kos — PRD (Final MVP) & E-Kos — SRS (Versi Ramping)          |
| Runtime & Bahasa       | Node.js (LTS $\ge$ 20) · JavaScript (ESM / CommonJS konsisten) |
| Framework & ORM        | Express.js · PostgreSQL ($\ge$ 15) · Prisma ORM                |
| Zona Waktu & Mata Uang | Tunggal `Asia/Jakarta` (WIB, UTC+7) · Rupiah (`INTEGER`)       |

---

## 1. Arsitektur Sistem & Tech Stack

### 1.1 Pola Arsitektur (_Layered Architecture_)

Backend menerapkan pola **Layered Architecture** untuk memisahkan tanggung jawab agar mudah diuji dan dikembangkan (`NFR-08`):

Layer Routes, Controller, dan Service tidak berada di folder `routes/`, `controllers/`, dan `services/` pada root `src/`. Ketiganya ada di dalam setiap modul `src/modules/<modul>/` sebagai berkas `<modul>.route.js`, `<modul>.controller.js`, dan `<modul>.service.js`, ditambah `<modul>.schema.js` untuk skema Zod (lihat Bagian 1.3).

1. **Routes Layer (`src/modules/<modul>/<modul>.route.js`):** Mendefinisikan _endpoint_ REST API dan merangkai _middleware_ (autentikasi, otorisasi, _rate limit_, _upload_, validasi).
2. **Middleware Layer (`src/middlewares/`):** Menangani keamanan lintas modul (JWT, `must_change_password`, RBAC, validasi Zod, Multer, dan _global error handler_).
3. **Controller Layer (`src/modules/<modul>/<modul>.controller.js`):** Menerima `req`, mengekstrak data tervalidasi, memanggil _Service_, dan mengembalikan respons JSON standar. Tidak boleh mengandung logika bisnis.
4. **Service Layer (`src/modules/<modul>/<modul>.service.js`):** Berisi seluruh aturan bisnis (BR-01 s.d. BR-21), kalkulasi tanggal & harga, orkestrasi transaksi atomik (`prisma.$transaction`), pencatatan `AuditLog`, dan pembuatan `Notification`.
5. **Data Access Layer (`prisma/`):** Akses PostgreSQL melalui Prisma Client serta _raw query_ terbatas untuk _pessimistic locking_ (`SELECT ... FOR UPDATE`).

### 1.2 Pemetaan Pustaka (_Tech Stack Mapping_)

| Pustaka                     | Peran dalam Sistem                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `express`                   | Kerangka kerja HTTP server dan routing REST API.                                                                                  |
| `@prisma/client` & `prisma` | ORM PostgreSQL, migrasi skema, transaksi ACID, dan _seeding_.                                                                     |
| `jsonwebtoken`              | Penerbitan dan verifikasi token JWT akses.                                                                                        |
| `bcrypt`                    | Hashing kata sandi pengguna dan admin (cost factor $\ge 10$).                                                                     |
| `cookie-parser`             | Membaca/menulis _HttpOnly Cookie_ untuk penyimpanan token JWT secara aman.                                                        |
| `zod`                       | Validasi ketat skema _request body_, _query params_, dan _route params_.                                                          |
| `multer`                    | Penanganan unggahan _multipart/form-data_ (foto kamar, dokumen identitas, bukti bayar, lampiran pengaduan).                       |
| `date-fns` & `date-fns-tz`  | Perhitungan bulan kalender (`addMonths`), konversi zona waktu `Asia/Jakarta` (WIB), dan pengecekan batas hari `00:00 WIB`.        |
| `uuid`                      | Pembuatan ID unik (`uuidv4`) untuk penamaan berkas aman di _storage_ dan referensi transaksi.                                     |
| `helmet`                    | Menambahkan _HTTP security headers_ standar.                                                                                      |
| `cors`                      | Mengatur _whitelist origin_ Frontend beserta `credentials: true` untuk cookie.                                                    |
| `express-rate-limit`        | Pembatasan laju permintaan pada _endpoint_ publik, login, dan unggahan berkas.                                                    |
| `pino` & `pino-http`        | _Structured JSON logging_ berkinerja tinggi dengan fitur `redact` untuk menyensor data sensitif.                                  |
| `dotenv`                    | Memuat konfigurasi lingkungan dari berkas `.env`.                                                                                 |
| _Tambahan opsional ringan_  | `node-cron` (menjalankan 3 _scheduled jobs_ pukul 00:00 WIB) serta `json2csv` / `pdfkit` (ekspor laporan CSV/PDF sesuai `FR-20`). |

### 1.3 Struktur Direktori Proyek

```text
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js                  # Seed Admin awal & skrip pemulihan admin
├── storage/
│   ├── public/rooms/            # Foto kamar (dapat disajikan statis)
│   └── private/                 # TIDAK boleh diakses langsung via static express
│       ├── identities/          # Dokumen KTP/identitas
│       ├── payments/            # Bukti pembayaran simulasi
│       └── complaints/          # Lampiran pengaduan
├── src/
│   ├── config/
│   │   ├── env.js               # Validasi .env menggunakan Zod saat startup
│   │   ├── prisma.js            # Singleton PrismaClient
│   │   ├── logger.js            # Konfigurasi Pino + redaction sensitif
│   │   └── multer.js            # Konfigurasi upload (filter MIME & batas 5 MB)
│   ├── middlewares/
│   │   ├── auth.middleware.js   # Verifikasi JWT + cek status Aktif + must_change_password
│   │   ├── rbac.middleware.js   # requireAdmin, requireActiveTenant, requireApprovedIdentity
│   │   ├── validate.middleware.js
│   │   ├── rateLimit.middleware.js
│   │   └── error.middleware.js  # Global error handler (Zod, Prisma, Multer, AppError)
│   ├── modules/
│   │   ├── auth/                # auth.route.js, auth.controller.js, auth.service.js, auth.schema.js
│   │   ├── users/               # Manajemen akun oleh Admin (nonaktif, reset password)
│   │   ├── rooms/               # RoomType, Room, RentalPrice, Discount, HouseRule
│   │   ├── identities/          # Unggah & verifikasi identitas + deteksi risiko BR-11
│   │   ├── payments/            # Pembayaran simulasi, lock atomik, batal mandiri, verifikasi, bukti
│   │   ├── leases/              # Sewa aktif, sewa manual, perpanjangan
│   │   ├── refunds/             # Pengajuan, pengajuan ulang 1x, pemrosesan admin
│   │   ├── bills/               # AdditionalService & ServiceBill
│   │   ├── complaints/          # Pengaduan & ComplaintNote
│   │   ├── notifications/       # Notifikasi portal & penanda baca
│   │   ├── dashboard/           # Agregasi dashboard admin & laporan CSV/PDF
│   │   ├── files/               # Endpoint terautentikasi untuk streaming file privat
│   │   └── audit/               # Service pencatatan & pembacaan AuditLog
│   ├── jobs/
│   │   ├── index.js             # Registrasi cron timezone Asia/Jakarta
│   │   ├── expireLeases.job.js
│   │   ├── markOverdueBills.job.js
│   │   └── leaseReminder.job.js
│   ├── utils/
│   │   ├── date.util.js         # Helper WIB, anchor_date + accumulated_months
│   │   ├── pricing.util.js      # Rumus harga + round half-up
│   │   ├── file.util.js         # Validasi magic-bytes & hapus file aman (fs.unlink)
│   │   ├── mask.util.js         # Masking nomor rekening refund (******1234)
│   │   └── appError.js          # Custom error class dengan HTTP status & error code
│   ├── app.js                   # Setup Express & middleware global
│   └── server.js                # Entry point server & start cron jobs
├── .env.example
└── package.json
```

---

## 2. Desain Basis Data (PostgreSQL + Prisma ORM)

### 2.1 Konvensi Desain Database

- **Primary Key:** `UUID` (`@default(uuid())`) untuk mencegah enumerasi ID (mengurangi risiko IDOR).
- **Nominal Uang:** `Int` (bilangan bulat Rupiah, tanpa `Float`/`Decimal`).
- **Tanggal vs. Waktu:**
  - Tanggal kalender murni (`start_date`, `anchor_date`, `end_date`, `due_date`) disimpan sebagai tipe `DATE` (`@db.Date`) yang merepresentasikan tanggal lokal WIB.
  - _Timestamp_ peristiwa (`created_at`, `submitted_at`, `decided_at`, dll.) disimpan sebagai `TIMESTAMPTZ` (`DateTime`) dan dikonversi ke `Asia/Jakarta` saat perhitungan bisnis atau tampilan.
- **Append-Only:** Tabel `PaymentTransaction`, `RefundRequest`, `IdentityDocument`, dan `AuditLog` tidak pernah dihapus (_no hard delete_).

### 2.2 Skema Model Prisma (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  ADMIN
  USER
}

enum AccountStatus {
  ACTIVE
  INACTIVE
}

enum IdentityStatus {
  NOT_UPLOADED
  PENDING_VERIFICATION
  NEEDS_REVISION
  APPROVED
  REJECTED_FINAL
}

enum RoomStatus {
  AVAILABLE
  LOCKED
  OCCUPIED
  MAINTENANCE
}

enum LeaseStatus {
  ACTIVE
  ENDED
  CANCELLED
}

enum PaymentType {
  INITIAL_RENT
  RENEWAL
  SERVICE_BILL
}

enum PaymentMethod {
  TRANSFER_BANK
  EWALLET
}

enum PaymentStatus {
  PENDING_VERIFICATION
  APPROVED
  REJECTED
  CANCELLED
}

enum RefundDestinationType {
  BANK
  EWALLET
}

enum RefundStatus {
  PENDING_REVIEW
  UNDER_REVIEW
  APPROVED
  REJECTED
  COMPLETED
}

enum BillStatus {
  UNPAID
  OVERDUE
  PENDING_VERIFICATION
  PAID
  CANCELLED
}

enum ComplaintStatus {
  SUBMITTED
  IN_PROGRESS
  RESOLVED
}

model User {
  id                 String        @id @default(uuid())
  name               String
  email              String        @unique
  passwordHash       String        @map("password_hash")
  role               UserRole      @default(USER)
  status             AccountStatus @default(ACTIVE)
  mustChangePassword Boolean       @default(false) @map("must_change_password")
  tokenVersion       Int           @default(0) @map("token_version")
  createdAt          DateTime      @default(now()) @map("created_at")
  updatedAt          DateTime      @updatedAt @map("updated_at")

  tenantProfile      TenantProfile?
  identityDocuments  IdentityDocument[]
  leases             Lease[]
  paymentTransactions PaymentTransaction[]
  refundRequests     RefundRequest[]
  serviceBills       ServiceBill[]
  complaints         Complaint[]
  notifications      Notification[]
  ruleAcknowledgments RuleAcknowledgment[]
  auditLogs          AuditLog[]    @relation("AuditActor")

  @@map("users")
}

model TenantProfile {
  id          String   @id @default(uuid())
  userId      String   @unique @map("user_id")
  fullName    String   @map("full_name")
  phoneNumber String   @map("phone_number")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id])

  @@map("tenant_profiles")
}

model IdentityDocument {
  id             String         @id @default(uuid())
  userId         String         @map("user_id")
  idNumber       String         @map("id_number")
  filePath       String         @map("file_path")
  status         IdentityStatus @default(PENDING_VERIFICATION)
  reason         String?
  fixInstruction String?        @map("fix_instruction")
  version        Int            @default(1)
  isCurrent      Boolean        @default(true) @map("is_current")
  verifiedBy     String?        @map("verified_by")
  verifiedAt     DateTime?      @map("verified_at")
  createdAt      DateTime       @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId, isCurrent])
  @@index([idNumber])
  @@map("identity_documents")
}

model RoomType {
  id          String   @id @default(uuid())
  name        String   @unique
  description String?
  facilities  String[] @default([])
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  rooms       Room[]
  rentalPrice RentalPrice?

  @@map("room_types")
}

model Room {
  id         String     @id @default(uuid())
  roomTypeId String     @map("room_type_id")
  roomNumber String     @unique @map("room_number")
  photos     String[]   @default([])
  status     RoomStatus @default(AVAILABLE)
  createdAt  DateTime   @default(now()) @map("created_at")
  updatedAt  DateTime   @updatedAt @map("updated_at")

  roomType            RoomType             @relation(fields: [roomTypeId], references: [id])
  leases              Lease[]
  paymentTransactions PaymentTransaction[]

  @@map("rooms")
}

model RentalPrice {
  id           String   @id @default(uuid())
  roomTypeId   String   @unique @map("room_type_id")
  monthlyPrice Int      @map("monthly_price")
  updatedAt    DateTime @updatedAt @map("updated_at")

  roomType RoomType @relation(fields: [roomTypeId], references: [id])

  @@map("rental_prices")
}

model Discount {
  id              String   @id @default(uuid())
  durationMonths  Int      @unique @map("duration_months") // 6 atau 12
  discountPercent Decimal  @default(0) @db.Decimal(5, 2) @map("discount_percent")
  updatedAt       DateTime @updatedAt @map("updated_at")

  @@map("discounts")
}

model HouseRule {
  id        String   @id @default(uuid())
  version   Int      @unique
  content   String
  createdAt DateTime @default(now()) @map("created_at")

  acknowledgments RuleAcknowledgment[]

  @@map("house_rules")
}

model RuleAcknowledgment {
  id                   String   @id @default(uuid())
  userId               String   @map("user_id")
  houseRuleId          String   @map("house_rule_id")
  paymentTransactionId String   @unique @map("payment_transaction_id")
  acknowledgedAt       DateTime @default(now()) @map("acknowledged_at")

  user               User               @relation(fields: [userId], references: [id])
  houseRule          HouseRule          @relation(fields: [houseRuleId], references: [id])
  paymentTransaction PaymentTransaction @relation(fields: [paymentTransactionId], references: [id])

  @@map("rule_acknowledgments")
}

model Lease {
  id                String      @id @default(uuid())
  userId            String      @map("user_id")
  roomId            String      @map("room_id")
  startDate         DateTime    @db.Date @map("start_date")
  anchorDate        DateTime    @db.Date @map("anchor_date")
  accumulatedMonths Int         @map("accumulated_months")
  endDate           DateTime    @db.Date @map("end_date")
  status            LeaseStatus @default(ACTIVE)
  isManual          Boolean     @default(false) @map("is_manual")
  createdBy         String?     @map("created_by")
  createdAt         DateTime    @default(now()) @map("created_at")
  updatedAt         DateTime    @updatedAt @map("updated_at")

  user                User                 @relation(fields: [userId], references: [id])
  room                Room                 @relation(fields: [roomId], references: [id])
  renewals            LeaseRenewal[]
  paymentTransactions PaymentTransaction[]
  serviceBills        ServiceBill[]
  complaints          Complaint[]

  @@index([status, endDate])
  @@map("leases")
}

model LeaseRenewal {
  id                   String   @id @default(uuid())
  leaseId              String   @map("lease_id")
  paymentTransactionId String   @unique @map("payment_transaction_id")
  durationMonths       Int      @map("duration_months")
  previousEndDate      DateTime @db.Date @map("previous_end_date")
  newEndDate           DateTime @db.Date @map("new_end_date")
  isRefunded           Boolean  @default(false) @map("is_refunded")
  createdAt            DateTime @default(now()) @map("created_at")

  lease              Lease              @relation(fields: [leaseId], references: [id])
  paymentTransaction PaymentTransaction @relation(fields: [paymentTransactionId], references: [id])

  @@map("lease_renewals")
}

model PaymentTransaction {
  id              String        @id @default(uuid())
  transactionCode String        @unique @map("transaction_code")
  userId          String        @map("user_id")
  type            PaymentType
  roomId          String?       @map("room_id")
  leaseId         String?       @map("lease_id")
  serviceBillId   String?       @map("service_bill_id")
  durationMonths  Int?          @map("duration_months")
  amount          Int
  paymentMethod   PaymentMethod @map("payment_method")
  proofFilePath   String        @map("proof_file_path")
  status          PaymentStatus @default(PENDING_VERIFICATION)
  rejectionReason String?       @map("rejection_reason")
  isSimulation    Boolean       @default(true) @map("is_simulation")
  submittedAt     DateTime      @default(now()) @map("submitted_at")
  decidedBy       String?       @map("decided_by")
  decidedAt       DateTime?     @map("decided_at")

  user               User                @relation(fields: [userId], references: [id])
  room               Room?               @relation(fields: [roomId], references: [id])
  lease              Lease?              @relation(fields: [leaseId], references: [id])
  serviceBill        ServiceBill?        @relation(fields: [serviceBillId], references: [id])
  receipt            TransactionReceipt?
  ruleAcknowledgment RuleAcknowledgment?
  leaseRenewal       LeaseRenewal?
  refundRequests     RefundRequest[]

  @@index([status, submittedAt])
  @@map("payment_transactions")
}

model TransactionReceipt {
  id                   String   @id @default(uuid())
  paymentTransactionId String   @unique @map("payment_transaction_id")
  receiptNumber        String   @unique @map("receipt_number")
  summarySnapshot      Json     @map("summary_snapshot")
  generatedAt          DateTime @default(now()) @map("generated_at")

  paymentTransaction PaymentTransaction @relation(fields: [paymentTransactionId], references: [id])

  @@map("transaction_receipts")
}

model RefundRequest {
  id                     String                @id @default(uuid())
  paymentTransactionId   String                @map("payment_transaction_id")
  userId                 String                @map("user_id")
  attemptNumber          Int                   @map("attempt_number") // 1 atau 2
  reason                 String
  destinationType        RefundDestinationType @map("destination_type")
  destinationNumber      String                @map("destination_number")
  destinationAccountName String                @map("destination_account_name")
  amount                 Int
  status                 RefundStatus          @default(PENDING_REVIEW)
  decisionReason         String?               @map("decision_reason")
  submittedAt            DateTime              @default(now()) @map("submitted_at")
  decidedBy              String?               @map("decided_by")
  decidedAt              DateTime?             @map("decided_at")
  completedAt            DateTime?             @map("completed_at")

  paymentTransaction PaymentTransaction @relation(fields: [paymentTransactionId], references: [id])
  user               User               @relation(fields: [userId], references: [id])

  @@unique([paymentTransactionId, attemptNumber])
  @@index([status, submittedAt])
  @@map("refund_requests")
}

model AdditionalService {
  id           String   @id @default(uuid())
  name         String   @unique
  defaultPrice Int      @map("default_price")
  billingCycle String   @map("billing_cycle")
  isMandatory  Boolean  @default(false) @map("is_mandatory")
  isActive     Boolean  @default(true) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  bills ServiceBill[]

  @@map("additional_services")
}

model ServiceBill {
  id                  String     @id @default(uuid())
  leaseId             String     @map("lease_id")
  userId              String     @map("user_id")
  additionalServiceId String     @map("additional_service_id")
  periodLabel         String     @map("period_label")
  amount              Int
  dueDate             DateTime   @db.Date @map("due_date")
  status              BillStatus @default(UNPAID)
  cancelReason        String?    @map("cancel_reason")
  createdAt           DateTime   @default(now()) @map("created_at")
  updatedAt           DateTime   @updatedAt @map("updated_at")

  lease               Lease                @relation(fields: [leaseId], references: [id])
  user                User                 @relation(fields: [userId], references: [id])
  additionalService   AdditionalService    @relation(fields: [additionalServiceId], references: [id])
  paymentTransactions PaymentTransaction[]

  @@index([status, dueDate])
  @@map("service_bills")
}

model Complaint {
  id             String          @id @default(uuid())
  leaseId        String          @map("lease_id")
  userId         String          @map("user_id")
  title          String
  description    String
  attachmentPath String?         @map("attachment_path")
  status         ComplaintStatus @default(SUBMITTED)
  createdAt      DateTime        @default(now()) @map("created_at")
  resolvedAt     DateTime?       @map("resolved_at")

  lease Lease           @relation(fields: [leaseId], references: [id])
  user  User            @relation(fields: [userId], references: [id])
  notes ComplaintNote[]

  @@map("complaints")
}

model ComplaintNote {
  id          String   @id @default(uuid())
  complaintId String   @map("complaint_id")
  authorId    String   @map("author_id")
  note        String
  isInternal  Boolean  @default(false) @map("is_internal")
  createdAt   DateTime @default(now()) @map("created_at")

  complaint Complaint @relation(fields: [complaintId], references: [id])

  @@map("complaint_notes")
}

model Notification {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  type        String
  title       String
  message     String
  referenceId String?  @map("reference_id")
  isRead      Boolean  @default(false) @map("is_read")
  createdAt   DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId, isRead, createdAt])
  @@map("notifications")
}

model AuditLog {
  id         String   @id @default(uuid())
  actorId    String?  @map("actor_id") // null jika SYSTEM (cron job)
  action     String
  entityType String   @map("entity_type")
  entityId   String   @map("entity_id")
  metadata   Json?
  createdAt  DateTime @default(now()) @map("created_at")

  actor User? @relation("AuditActor", fields: [actorId], references: [id])

  @@index([entityType, entityId])
  @@index([createdAt])
  @@map("audit_logs")
}
```

### 2.3 Partial Unique Indexes (Migrasi SQL Khusus)

Karena Prisma Schema belum mendukung _partial unique index_ secara deklaratif, tambahkan pernyataan SQL berikut pada berkas migrasi kustom (`prisma migrate dev --create-only`) untuk menjamin integritas data di tingkat PostgreSQL (`NFR-03`):

```sql
-- 1. Maksimal 1 sewa ACTIVE per kamar
CREATE UNIQUE INDEX uq_leases_active_room
  ON leases (room_id) WHERE status = 'ACTIVE';

-- 2. Maksimal 1 sewa ACTIVE per pengguna
CREATE UNIQUE INDEX uq_leases_active_user
  ON leases (user_id) WHERE status = 'ACTIVE';

-- 3. Maksimal 1 pembayaran sewa awal PENDING_VERIFICATION per kamar
CREATE UNIQUE INDEX uq_tx_pending_initial_room
  ON payment_transactions (room_id)
  WHERE type = 'INITIAL_RENT' AND status = 'PENDING_VERIFICATION';

-- 4. Maksimal 1 pembayaran sewa awal PENDING_VERIFICATION per pengguna
CREATE UNIQUE INDEX uq_tx_pending_initial_user
  ON payment_transactions (user_id)
  WHERE type = 'INITIAL_RENT' AND status = 'PENDING_VERIFICATION';

-- 5. Maksimal 1 pembayaran perpanjangan PENDING_VERIFICATION per sewa
CREATE UNIQUE INDEX uq_tx_pending_renewal_lease
  ON payment_transactions (lease_id)
  WHERE type = 'RENEWAL' AND status = 'PENDING_VERIFICATION';
```

---

## 3. Desain Autentikasi, Otorisasi, & Keamanan

### 3.1 Strategi JWT & Sesi (`jsonwebtoken` + `cookie-parser`)

- **Token Payload:** `{ sub: user.id, role: user.role, tv: user.tokenVersion }`.
- **Penyimpanan:** Token dikirim melalui _HttpOnly Cookie_ (`ekos_token`, `httpOnly: true`, `sameSite: 'lax'`, `secure: NODE_ENV === 'production'`, masa berlaku `24h` sesuai `JWT_EXPIRES_IN`). Sistem hanya memakai satu token JWT ini; tidak ada token kedua untuk memperpanjang sesi. Setelah token kedaluwarsa, pengguna login ulang. Alternatif `Authorization: Bearer <token>` juga didukung untuk pengujian API.
- **Pencabutan Sesi Seketika:** Saat Admin menonaktifkan akun (`status = INACTIVE`) atau mereset password, `tokenVersion` dinaikkan (`+1`). Middleware `authenticate` memverifikasi token lalu mencocokkan `user.status === 'ACTIVE'` dan `user.tokenVersion === payload.tv` di database, sehingga akun nonaktif langsung terblokir pada permintaan berikutnya.

### 3.2 Rantai Middleware Keamanan

Urutan middleware global pada `app.js`:

1. `helmet()` — Header keamanan HTTP.
2. `cors({ origin: env.FRONTEND_URL, credentials: true })` — Batasi _origin_ hanya ke Frontend E-Kos.
3. `pinoHttp({ logger })` — Logging permintaan HTTP terstruktur.
4. `express.json({ limit: '1mb' })` & `cookieParser()`.
5. `express-rate-limit`:
   - Global API: maks. 120 req / menit per IP.
   - Auth (`/api/v1/auth/login`, `/register`): maks. 10 req / 15 menit per IP.

Middleware per _route_:

- `authenticate`: Memvalidasi JWT, `status = ACTIVE`, dan `tokenVersion`.
- `enforcePasswordChanged`: Memblokir seluruh _endpoint_ (kecuali `POST /api/v1/auth/change-password` dan `/logout`) dengan HTTP `403` (`PASSWORD_CHANGE_REQUIRED`) apabila `req.user.mustChangePassword === true`.
- `requireAdmin`: Memastikan `req.user.role === 'ADMIN'`.
- `requireActiveTenant`: Memastikan terdapat `Lease` berstatus `ACTIVE` milik `req.user.id` dan menempelkan `req.activeLease`.
- `requireApprovedIdentity`: Memastikan `IdentityDocument` terbaru milik `req.user.id` berstatus `APPROVED`.
- `validate(zodSchema)`: Memvalidasi `body`, `query`, dan `params` sebelum masuk ke controller.

**Batas validasi skema Zod:** batas panjang dan format setiap *field* mengikuti SRS sebagai satu-satunya sumber kebenaran, yaitu SRS-1.1 dan SRS-1.2 (autentikasi), SRS-3.1 (identitas), SRS-7.1 (refund), dan Modul 9 (pengaduan). Angka batas tidak disalin ke SDD; angka hanya ditulis langsung di berkas `src/modules/<modul>/<modul>.schema.js`.

### 3.3 Keamanan Berkas Privat & Redaction Log

- **Upload (`multer`):**
  - Batas ukuran keras `limits: { fileSize: 5 * 1024 * 1024 }` (5 MB).
  - Validasi ekstensi & MIME (`image/jpeg`, `image/png`, `application/pdf`) ditambah pemeriksaan _magic bytes_ di `file.util.js` sebelum disimpan permanen.
  - Nama berkas diganti menjadi `${uuidv4()}.${ext}` agar aman dari _path traversal_.
- **Akses Berkas Privat (`GET /api/v1/files/:category/:filename`):**
  - Memerlukan `authenticate`.
  - Server memeriksa kepemilikan berkas di database (`IdentityDocument`, `PaymentTransaction`, atau `Complaint`). Hanya pemilik berkas atau `ADMIN` yang dapat mengunduh/menampilkan stream berkas; selain itu kembalikan `403 Forbidden` (proteksi IDOR, `NFR-01`).
- **Pino Redaction (`NFR-02` & `NFR-07`):**
  ```js
  // src/config/logger.js
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.password',
      '*.newPassword',
      '*.temporaryPassword',
      '*.destinationNumber',
      '*.destination_number'
    ],
    censor: '[REDACTED]'
  }
  ```

---

## 4. Desain Logika Inti & Transaksi Atomik

### 4.1 Helper Tanggal WIB & Perhitungan Harga

- **Tanggal (`src/utils/date.util.js`):**
  - Menggunakan `toZonedTime(new Date(), 'Asia/Jakarta')` dari `date-fns-tz` untuk menentukan `todayWIB` (`yyyy-MM-dd`).
  - `calculateEndDate(anchorDate, accumulatedMonths)` menggunakan `addMonths(anchorDate, accumulatedMonths)` dari `date-fns`, yang secara bawaan mematuhi aturan bulan kalender (31 Jan + 1 bulan = 28/29 Feb; 31 Jan + 2 bulan = 31 Mar).
- **Harga (`src/utils/pricing.util.js`):**
  - `calculateTotalRent(monthlyPrice, durationMonths, discountPercent)`:
    $$\text{raw} = \text{monthlyPrice} \times \text{durationMonths} \times \left(1 - \frac{\text{discountPercent}}{100}\right)$$
  - Pembulatan _round half-up_ untuk bilangan positif: `Math.floor(raw + 0.5)`.
  - Harga perpanjangan memakai `calculateTotalRent` yang sama, dengan `RentalPrice` dan `Discount` yang berlaku saat pembayaran perpanjangan dikirim, lalu dikunci pada `PaymentTransaction.amount` (BR-18).

### 4.2 Alur Atomik Pembayaran Sewa Awal & Penguncian Kamar

Diimplementasikan di `payments.service.js` (`submitInitialRentPayment`):

1. **Pra-transaksi (sebelum kunci kamar):**
   - Validasi berkas `req.file` (tipe MIME/magic bytes & ukuran $\le$ 5 MB). Jika gagal, hapus berkas sementara dan lempar `400`.
   - Validasi `ruleAcknowledged === true`, `identity.status === 'APPROVED'`, dan pengguna tidak memiliki transaksi `INITIAL_RENT` berstatus `PENDING_VERIFICATION`.
2. **Transaksi Prisma (`prisma.$transaction`):**
   - Jalankan _pessimistic lock_:
     ```sql
     SELECT id, status, room_type_id FROM rooms WHERE id = $1 FOR UPDATE
     ```
   - Jika `room.status !== 'AVAILABLE'`, lempar `409 Conflict` (`ROOM_UNAVAILABLE`).
   - **Cek keras BR-11:** Query apakah ada `Lease` berstatus `ACTIVE` yang pemiliknya memiliki `IdentityDocument` aktif dengan `idNumber` sama dengan pengguna saat ini. Jika ada, lempar `409 Conflict` (`IDENTITY_NUMBER_IN_USE`) dengan pesan _"Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin."_
   - Pindahkan/simpan berkas bukti ke `storage/private/payments/`.
   - Update `Room.status = 'LOCKED'`.
   - Ambil `RentalPrice` & `Discount` saat ini, hitung `amount` (integer).
   - Insert `PaymentTransaction` (`type = 'INITIAL_RENT'`, `status = 'PENDING_VERIFICATION'`, `isSimulation = true`), `RuleAcknowledgment`, `TransactionReceipt`, dan `AuditLog`.
3. **Penanganan Error (`catch`):**
   - Jika _commit_ gagal (termasuk bentrok _partial unique index_ `P2002`), Prisma otomatis _rollback_ dan blok `catch` wajib memanggil `fs.unlink(savedFilePath)` agar tidak ada berkas sampah (_orphan file_, `NFR-06`).

---

## 5. Kontrak REST API (_API Contract_)

### 5.1 Konvensi Respons Standar

- **Base Path:** `/api/v1`
- **Format Sukses:**
  ```json
  {
    "success": true,
    "message": "Deskripsi singkat",
    "data": {},
    "meta": { "page": 1, "limit": 20, "total": 100 }
  }
  ```
- **Format Error:**
  ```json
  {
    "success": false,
    "error": {
      "code": "ROOM_UNAVAILABLE",
      "message": "Maaf, kamar ini baru saja dipesan oleh pengguna lain.",
      "details": []
    }
  }
  ```

### 5.2 Daftar Endpoint per Modul

#### A. Autentikasi & Pengelolaan Akun

| Method  | Endpoint                          | Akses  | Deskripsi & Catatan Kunci                                                                                             |
| ------- | --------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------- |
| `POST`  | `/auth/register`                  | Publik | Daftar (`name`, `email`, `password`).                                                                                 |
| `POST`  | `/auth/login`                     | Publik | Login; set _HttpOnly cookie_; kembalikan profil + `mustChangePassword` + `isActiveTenant`.                            |
| `POST`  | `/auth/logout`                    | Auth   | Hapus cookie sesi.                                                                                                    |
| `GET`   | `/auth/me`                        | Auth   | Profil pengguna, status identitas terkini, status sewa aktif, dan jumlah notifikasi belum dibaca.                     |
| `POST`  | `/auth/change-password`           | Auth   | Wajib jika `mustChangePassword = true` (`newPassword`, `confirmPassword`).                                            |
| `GET`   | `/admin/users`                    | Admin  | Daftar pengguna (filter status, peran, pencarian email/nama).                                                         |
| `POST`  | `/admin/users/:id/reset-password` | Admin  | Generate password sementara acak (tampil sekali di respons), set `mustChangePassword = true`, naikkan `tokenVersion`. |
| `PATCH` | `/admin/users/:id/status`         | Admin  | Ubah `ACTIVE` $\leftrightarrow$ `INACTIVE` (validasi 3 syarat FR-01 saat menonaktifkan).                              |

#### B. Katalog Publik, Kamar, Harga, Diskon, & Peraturan

| Method       | Endpoint                     | Akses  | Deskripsi & Catatan Kunci                                                                                                                   |
| ------------ | ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`        | `/public/rooms`              | Publik | Daftar kamar, tipe, foto, fasilitas, harga bulanan, diskon, status ketersediaan.                                                            |
| `GET`        | `/public/rooms/:id`          | Publik | Detail kamar + simulasi rincian harga (1, 6, 12 bulan).                                                                                     |
| `GET`        | `/public/house-rules/latest` | Publik | Peraturan kos versi aktif terbaru.                                                                                                          |
| `POST/PATCH` | `/admin/room-types` (`/:id`) | Admin  | Kelola tipe kamar dan fasilitas.                                                                                                            |
| `POST/PATCH` | `/admin/rooms` (`/:id`)      | Admin  | Kelola kamar, unggah foto (`multipart`), ubah status (`AVAILABLE`/`MAINTENANCE`; tolak ubah manual jika `LOCKED` atau punya sewa `ACTIVE`). |
| `PUT`        | `/admin/pricing/:roomTypeId` | Admin  | Atur `monthlyPrice` (integer $> 0$).                                                                                                        |
| `PUT`        | `/admin/discounts`           | Admin  | Atur `discountPercent` untuk durasi `6` dan `12` bulan.                                                                                     |
| `POST`       | `/admin/house-rules`         | Admin  | Terbitkan versi baru peraturan kos (`version + 1`).                                                                                         |

#### C. Verifikasi Identitas

| Method  | Endpoint                         | Akses | Deskripsi & Catatan Kunci                                                                                                                                               |
| ------- | -------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/identity/me`                   | Auth  | Status identitas terkini, instruksi perbaikan, dan riwayat unggahan.                                                                                                    |
| `POST`  | `/identity`                      | Auth  | Unggah/unggah ulang (`multipart`: `fullName`, `phoneNumber`, `idNumber`, `documentFile`).                                                                               |
| `GET`   | `/admin/identities`              | Admin | Antrean verifikasi identitas (sertakan flag risiko: `isIdNumberInActiveLease`, `isIdNumberFromRiskyAccount`).                                                           |
| `PATCH` | `/admin/identities/:id/decision` | Admin | Putuskan `APPROVED`, `NEEDS_REVISION` (`reason` & `fixInstruction` wajib), atau `REJECTED_FINAL` (`reason` wajib). Mendukung `APPROVED` $\rightarrow$ `NEEDS_REVISION`. |

#### D. Pembayaran Simulasi, Pembatalan Mandiri, & Bukti

| Method  | Endpoint                          | Akses                  | Deskripsi & Catatan Kunci                                                                                                                                                                                                                           |
| ------- | --------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`  | `/payments/initial-rent`          | Identity `APPROVED`    | `multipart`: `roomId`, `durationMonths`, `ruleAcknowledged`, `paymentMethod`, `proofFile`. Menjalankan transaksi atomik penguncian kamar.                                                                                                           |
| `POST`  | `/payments/renewal`               | Active Tenant          | `multipart`: `durationMonths`, `ruleAcknowledged`, `paymentMethod`, `proofFile`. Cek blokir dua arah refund & transaksi ganda. Harga perpanjangan dihitung dari tarif (`RentalPrice`) dan diskon (`Discount`) yang berlaku saat pembayaran dikirim. |
| `POST`  | `/payments/service-bills/:billId` | Auth (Pemilik Tagihan) | `multipart`: `paymentMethod`, `proofFile`. Berlaku untuk tagihan `UNPAID`/`OVERDUE` milik penyewa maupun mantan penyewa.                                                                                                                            |
| `POST`  | `/payments/:id/cancel`            | Auth (Pemilik)         | Pembatalan mandiri saat `PENDING_VERIFICATION`; status menjadi `CANCELLED` (Dibatalkan, transaksi tidak dihapus); lepas kunci kamar / kembalikan status tagihan / akhiri sewa jika perpanjangan lewat batas.                                        |
| `GET`   | `/payments/me`                    | Auth                   | Riwayat transaksi pribadi (termasuk akses baca mantan penyewa).                                                                                                                                                                                     |
| `GET`   | `/payments/:id/receipt`           | Auth / Admin           | Detail & unduh bukti transaksi otomatis berpenanda simulasi.                                                                                                                                                                                        |
| `GET`   | `/admin/payments`                 | Admin                  | Antrean pembayaran (sertakan flag `isOverdueReview` jika $> 24$ jam).                                                                                                                                                                               |
| `PATCH` | `/admin/payments/:id/decision`    | Admin                  | Putuskan `APPROVED` (aktivasi sewa/perpanjangan/lunas) atau `REJECTED` (`rejectionReason` wajib sesuai 3 alasan sah).                                                                                                                               |

#### E. Sewa Aktif & Sewa Manual

| Method | Endpoint               | Akses | Deskripsi & Catatan Kunci                                                                                                                    |
| ------ | ---------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/leases/me`           | Auth  | Informasi sewa aktif & riwayat sewa milik pengguna.                                                                                          |
| `GET`  | `/admin/leases`        | Admin | Daftar seluruh sewa (filter status, penanda `isManual`).                                                                                     |
| `POST` | `/admin/leases/manual` | Admin | Buat sewa manual (`userId`, `roomId`, `startDate`, `endDate`); validasi identitas `APPROVED`, BR-11, kamar `AVAILABLE`, dan rentang tanggal. |

#### F. Refund

| Method  | Endpoint                    | Akses         | Deskripsi & Catatan Kunci                                                                                                                                |
| ------- | --------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`  | `/refunds`                  | Active Tenant | Ajukan refund pertama (24 jam sejak `approved_at`) atau ulang ke-2 (24 jam sejak `decided_at` penolakan pertama). Validasi blokir dua arah perpanjangan. |
| `GET`   | `/refunds/me`               | Auth          | Daftar refund pribadi (`destinationNumber` di-_masking_ `******1234`).                                                                                   |
| `GET`   | `/admin/refunds`            | Admin         | Antrean refund (sertakan flag `isOverdueReview` jika $> 48$ jam).                                                                                        |
| `GET`   | `/admin/refunds/:id`        | Admin         | Detail refund lengkap (termasuk nomor tujuan untuk keperluan pemrosesan).                                                                                |
| `PATCH` | `/admin/refunds/:id/status` | Admin         | Transisi `UNDER_REVIEW`, `APPROVED` (batalkan sewa / kurangi `accumulatedMonths`), `REJECTED` (hanya alasan data tujuan tidak valid), atau `COMPLETED`.  |

#### G. Layanan Tambahan, Tagihan, Pengaduan, & Berkas Privat

| Method           | Endpoint                     | Akses         | Deskripsi & Catatan Kunci                                                                                               |
| ---------------- | ---------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET/POST/PATCH` | `/admin/services` (`/:id`)   | Admin         | Kelola daftar layanan tambahan (nama, tarif default, siklus, wajib/opsional).                                           |
| `GET/POST`       | `/admin/bills`               | Admin         | Daftar & buat tagihan baru untuk penyewa aktif.                                                                         |
| `PATCH`          | `/admin/bills/:id/cancel`    | Admin         | Batalkan tagihan (`cancelReason` wajib; hanya dari `UNPAID`/`OVERDUE`).                                                 |
| `GET`            | `/bills/me`                  | Auth          | Daftar tagihan pribadi (termasuk tagihan belum lunas mantan penyewa).                                                   |
| `POST`           | `/complaints`                | Active Tenant | Buat pengaduan (`multipart`: `title`, `description`, `attachment` opsional).                                            |
| `GET`            | `/complaints/me`             | Auth          | Daftar & detail pengaduan pribadi (hanya catatan `isInternal = false`; _read-only_ bagi mantan penyewa).                |
| `GET`            | `/admin/complaints`          | Admin         | Daftar seluruh pengaduan.                                                                                               |
| `PATCH`          | `/admin/complaints/:id`      | Admin         | Ubah status (`IN_PROGRESS`/`RESOLVED`, tanpa _reopen_) & tambah `ComplaintNote` (`isInternal`).                         |
| `GET`            | `/files/:category/:filename` | Auth          | Streaming berkas privat (`identities`, `payments`, `complaints`) dengan pengecekan kepemilikan ketat (IDOR protection). |

#### H. Notifikasi, Dashboard, Laporan, & Audit Log

| Method  | Endpoint                  | Akses | Deskripsi & Catatan Kunci                                                                                                                                                                    |
| ------- | ------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/notifications/me`       | Auth  | Daftar notifikasi portal & pengingat masa sewa/tagihan.                                                                                                                                      |
| `PATCH` | `/notifications/:id/read` | Auth  | Tandai notifikasi telah dibaca (atau `/notifications/read-all`).                                                                                                                             |
| `GET`   | `/admin/dashboard`        | Admin | Agregasi ringkasan kamar (+ lama terkunci), penyewa aktif, antrean verifikasi/refund (+ penanda terlambat ditinjau), tagihan, pengaduan, sewa mendekati akhir, dan kamar dari sewa berakhir. |
| `GET`   | `/admin/reports`          | Admin | Rekap laporan (query: `reportType`, `dateFrom`, `dateTo`, `type`, `status`).                                                                                                                 |
| `GET`   | `/admin/reports/export`   | Admin | Ekspor laporan ke `format=csv` atau `format=pdf` (header `Content-Disposition: attachment`).                                                                                                 |
| `GET`   | `/admin/audit-logs`       | Admin | Riwayat `AuditLog` dengan filter `entityType`, `action`, `actorId`, `dateFrom`, `dateTo`.                                                                                                    |

---

## 6. Pekerjaan Terjadwal (_Scheduled Jobs_) & Seeding

### 6.1 Konfigurasi Cron (`Asia/Jakarta`)

Dijalankan setiap hari pukul `00:00` WIB (`0 0 * * *` dengan opsi `timezone: 'Asia/Jakarta'`). Setiap _job_ dijalankan secara idempoten dan menulis log terstruktur ke Pino:

1. **`expireLeases.job.js`:**
   - Cari `Lease` dengan `status = 'ACTIVE'` dan `endDate < todayWIB` yang **tidak** memiliki `PaymentTransaction` bertipe `RENEWAL` berstatus `PENDING_VERIFICATION`.
   - Per sewa dalam transaksi: ubah `Lease.status = 'ENDED'`, catat `AuditLog` (`actorId = null`, `action = 'LEASE_AUTO_ENDED'`), buat `Notification`. Biarkan `Room.status = 'OCCUPIED'`.
2. **`markOverdueBills.job.js`:**
   - Update `ServiceBill` dengan `status = 'UNPAID'` dan `dueDate < todayWIB` menjadi `status = 'OVERDUE'`, lalu buat `Notification` untuk tiap pengguna terdampak.
3. **`leaseReminder.job.js`:**
   - Cari `Lease` berstatus `ACTIVE` dengan selisih `endDate - todayWIB` tepat `7` atau `3` hari.
   - Pastikan belum ada `Notification` bertipe `LEASE_REMINDER_H7` / `LEASE_REMINDER_H3` untuk `referenceId = lease.id` pada hari yang sama sebelum membuat notifikasi baru.

### 6.2 Initial Seeding & Pemulihan Admin (`prisma/seed.js`)

- Membuat akun Admin pertama dari `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` (jika belum ada), serta membuat `HouseRule` versi `1` dan entri `Discount` default (`6` bulan = `0%`, `12` bulan = `0%`).
- Menyediakan skrip CLI terpisah (`npm run admin:recover`) untuk mereset password Admin melalui akses server apabila satu-satunya Admin lupa password (`FR-01`).

---

## 7. Konfigurasi Lingkungan (`.env`) & Strategi Pengujian

### 7.1 Variabel Lingkungan Wajib

```env
NODE_ENV=development
PORT=4000
TZ=Asia/Jakarta
DATABASE_URL=postgresql://user:pass@localhost:5432/ekos_db?schema=public
FRONTEND_URL=http://localhost:5173
JWT_SECRET=ganti_dengan_secret_minimal_32_karakter
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=10
STORAGE_ROOT=./storage
SEED_ADMIN_EMAIL=admin@ekos.local
SEED_ADMIN_PASSWORD=GantiPasswordKuat123!
```

### 7.2 Skenario Pengujian Kritis Backend

Sebelum masuk ke integrasi Frontend, backend wajib lulus pengujian berikut:

1. **Concurrency / Race Condition Test:** Kirim 2 permintaan paralel `POST /payments/initial-rent` untuk `roomId` yang sama menggunakan 2 akun berbeda $\rightarrow$ tepat 1 mengembalikan `201`, 1 mengembalikan `409`, hanya ada 1 transaksi di DB, dan berkas bukti dari permintaan gagal terhapus dari `storage/private/payments/`.
2. **Boundary Date Test (WIB):** Uji `addMonths` pada 31 Jan $\rightarrow$ 28 Feb $\rightarrow$ perpanjang 1 bulan $\rightarrow$ 31 Mar, serta pengujian `ExpireLeasesJob` saat ada vs. tidak ada perpanjangan `PENDING_VERIFICATION`.
3. **Security & Privacy Test:** Uji akses IDOR lintas pengguna pada `GET /files/...` dan `GET /payments/:id/receipt` (wajib `403`), pastikan akun `INACTIVE` langsung ditolak pada request berikutnya, dan pastikan output log Pino menyensor `password` serta `destinationNumber`.
4. **Refund Re-submission & Two-Way Block Test:** Uji blokir perpanjangan saat refund `PENDING_REVIEW`, blokir refund sewa awal saat perpanjangan `PENDING_VERIFICATION`, serta batas maksimal 1 kali pengajuan ulang dalam 24 jam pasca-penolakan.
