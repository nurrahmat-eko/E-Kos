# E-Kos — Software Design Document (SDD) Frontend

_Spesifikasi Arsitektur Antarmuka, Manajemen State, Routing, Keamanan Sisi Klien, dan Integrasi REST API · React + JavaScript + Vite + CSS_

| Informasi              | Keterangan                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------- |
| Nama Produk            | E-Kos (Frontend Web Application)                                                      |
| Dokumen Acuan          | `README.md`, E-Kos — PRD (Final MVP), E-Kos — SRS (Versi Ramping), E-Kos — SDD Backend |
| Bahasa & Build Tool    | JavaScript (ESM) · React 19 · Vite 6 · CSS (PostCSS-ready)                            |
| Target Viewport        | Responsif seluler ($\ge 360\text{ px}$) hingga desktop ($\ge 1280\text{ px}$) (`NFR-05`) |
| Zona Waktu & Mata Uang | Tunggal `Asia/Jakarta` (WIB, UTC+7) · Rupiah (`IDR`, bilangan bulat tanpa desimal)    |
| Origin Lokal Default   | `http://localhost:5173` (terhubung ke Backend `http://localhost:4000/api/v1`)          |

---

## 1. Arsitektur Sistem, Tech Stack, & Penyelarasan Dokumen

### 1.1 Pola Arsitektur (*Feature-Based Modular Architecture*)

Sesuai `NFR-08` (pemeliharaan) dan rancangan monorepo pada `README.md`, Frontend E-Kos menerapkan **Feature-Based Modular Architecture** yang memisahkan lapisan tampilan (*UI*), navigasi (*pages/routes*), logika fitur & akses data (*features*), serta infrastruktur bersama (*services/context/utils*):

1. **Presentation & Shared UI Layer (`src/components/`):** Komponen presentasional lintas modul (`ui/`, `layout/`, `feedback/`) tanpa logika bisnis spesifik domain.
2. **Feature Module Layer (`src/features/<modul>/`):** Berisi API adapter (`<modul>.api.js`), TanStack Query hooks (`<modul>.hooks.js`), skema validasi form Zod (`<modul>.schema.js`), dan komponen domain spesifik per modul. Struktur 12 modul sejajar 1-ke-1 dengan `backend/src/modules/`.
3. **Page & Routing Layer (`src/pages/` & `src/routes/`):** Halaman per konteks peran (`public/`, `auth/`, `prospective-tenant/`, `tenant/`, `admin/`) yang menyusun komponen fitur serta dilindungi *route guards*.
4. **Core Infrastructure Layer (`src/services/`, `src/context/`, `src/constants/`, `src/utils/`, `src/hooks/`):** Konfigurasi HTTP client berkredensial (*HttpOnly cookie*), state sesi autentikasi, pemetaan enum, helper format Rupiah/WIB, dan utilitas berkas privat.

### 1.2 Pemetaan Pustaka (*Tech Stack Mapping*)

Stack mengikuti rencana awal di `README.md` (**React + JavaScript + CSS + Vite**) dilengkapi pustaka ringan yang mendukung seluruh persyaratan SRS dan kontrak SDD Backend:

| Pustaka                              | Peran dalam Sistem                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `react` & `react-dom`                | Pustaka utama pembangunan antarmuka deklaratif berbasis komponen (JavaScript ESM, ekstensi `.jsx`/`.js`).                |
| `vite` & `@vitejs/plugin-react`      | *Build tool* dan dev server cepat pada port `5173` (cocok dengan `FRONTEND_URL` di Backend).                             |
| `react-router-dom`                   | Routing SPA, nested layouts (`PublicLayout`, `PortalLayout`, `AdminLayout`), dan implementasi *route guards*.            |
| `axios`                              | Klien HTTP ke `/api/v1` dengan `withCredentials: true` (cookie sesi), `multipart/form-data`, `responseType: 'blob'`, dan interceptor `401`/`403`. |
| `@tanstack/react-query`              | Manajemen *server state*, caching, refetch otomatis, invalidasi cache pasca-mutasi, serta penanganan status loading/error. |
| `react-hook-form` + `zod` + `@hookform/resolvers` | Manajemen formulir dan validasi sisi klien yang konsisten dengan skema Zod di Backend serta batas panjang SRS.           |
| `date-fns`                           | Pemformatan tanggal/waktu WIB, perhitungan selisih hari jatuh tempo/sisa sewa, dan durasi antrean.                       |
| `lucide-react`                       | Pustaka ikon SVG ringan untuk navigasi, status badge, notifikasi, dan tombol aksi.                                       |
| `CSS` (`tokens.css`, `global.css`, `print.css`) + `postcss` | Styling modular berbasis CSS Custom Properties, responsif mobile-first, dan aturan `@media print` untuk cetak/unduh bukti transaksi (`BR-13`). |
| `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` | Pengujian unit (kalkulasi harga, tanggal, masking) dan pengujian integrasi komponen/guard di `src/tests/`.               |

### 1.3 Struktur Direktori Proyek

Struktur direktori `frontend/` berikut telah dibuat pada repositori monorepo E-Kos dan menjadi acuan implementasi tim Frontend:

```text
frontend/
├── public/                             # Aset statis publik
│   ├── images/                         # Gambar statis landing/profil kos
│   └── documents/                      # Dokumen statis pendukung (opsional/fallback)
├── src/
│   ├── assets/                         # Aset terbundel Vite (images/, icons/, fonts/)
│   ├── components/                     # Komponen UI reusable lintas modul
│   │   ├── ui/                         # Button, Input, Select, Textarea, Modal, Badge, Card, Table, FileUpload, Pagination
│   │   ├── layout/                     # PublicLayout, PortalLayout, AdminLayout, Navbar, Sidebar, Footer
│   │   └── feedback/                   # SimulationBanner, Alert, Toast, Spinner, EmptyState, ErrorBoundary, ConfirmDialog, PrivateFileViewer
│   ├── context/
│   │   └── AuthContext.jsx             # Provider sesi autentikasi berbasis GET /api/v1/auth/me
│   ├── constants/
│   │   └── enums.js                    # Konstanta enum 100% sinkron dengan Prisma schema Backend
│   ├── features/                       # 12 modul fitur sejajar 1-ke-1 dengan backend/src/modules/
│   │   ├── auth/                       # Login, Register, Wajib Ganti Password
│   │   ├── users/                      # Admin: daftar pengguna, reset password 1x, nonaktif/aktifkan akun
│   │   ├── rooms/                      # Publik & Admin: katalog kamar, tipe, harga bulanan, diskon, peraturan kos
│   │   ├── identities/                 # Unggah/unggah ulang KTP, status & instruksi perbaikan, verifikasi + flag risiko BR-11
│   │   ├── payments/                   # Sewa awal atomik, batal mandiri, riwayat, bukti transaksi, verifikasi admin
│   │   ├── leases/                     # Sewa aktif, riwayat sewa, perpanjangan sewa, buat sewa manual (Admin)
│   │   ├── refunds/                    # Pengajuan & ulang 1x refund, masking nomor tujuan, pemrosesan admin
│   │   ├── bills/                      # Master layanan tambahan & tagihan layanan (buat, bayar, batalkan)
│   │   ├── complaints/                 # Buat & pantau pengaduan, catatan internal vs publik
│   │   ├── notifications/              # Pusat notifikasi portal, badge unread, tandai baca
│   │   ├── dashboard/                  # Dashboard operasional admin, laporan terfilter, ekspor CSV/PDF
│   │   └── audit/                      # Admin: pembacaan & filter AuditLog
│   ├── hooks/                          # Custom hooks global (useAuth, useDebounce, usePrivateFile)
│   ├── pages/                          # Halaman terkelompok per peran (sesuai README.md)
│   │   ├── public/                     # HomePage, RoomCatalogPage, RoomDetailPage, HouseRulesPage
│   │   ├── auth/                       # LoginPage, RegisterPage, ChangePasswordPage
│   │   ├── prospective-tenant/         # PortalDashboardPage, IdentityVerificationPage, CheckoutRoomPage
│   │   ├── tenant/                     # MyLeasePage, RenewalPage, MyPaymentsPage, ReceiptPage, MyRefundsPage, MyBillsPage, MyComplaintsPage, NotificationsPage
│   │   └── admin/                      # AdminDashboardPage, AdminRoomsPage, AdminPricingPage, AdminHouseRulesPage, AdminIdentitiesPage, AdminPaymentsPage, AdminLeasesPage, AdminRefundsPage, AdminBillsPage, AdminComplaintsPage, AdminUsersPage, AdminReportsPage, AdminAuditLogsPage
│   ├── routes/
│   │   ├── index.jsx                   # Definisi rute React Router
│   │   ├── ProtectedRoute.jsx          # Guard login & pemaksaan mustChangePassword
│   │   ├── RoleRoute.jsx               # Guard role (ADMIN/USER), isActiveTenant, identityStatus
│   │   └── routePaths.js               # Konstanta path rute tunggal
│   ├── services/
│   │   ├── apiClient.js                # Instance Axios (baseURL /api/v1, withCredentials: true, interceptors)
│   │   └── fileService.js              # Helper fetch berkas privat (Blob/ObjectURL) & download ekspor CSV/PDF
│   ├── styles/
│   │   ├── tokens.css                  # CSS Custom Properties (warna, tipografi, spacing, radius)
│   │   ├── global.css                  # Base reset & utility layout
│   │   └── print.css                   # Styling cetak/PDF khusus bukti transaksi (TransactionReceipt)
│   ├── utils/                          # currency.util.js, date.util.js, validation.util.js, error.util.js, mask.util.js
│   ├── tests/                          # Unit & integration tests (Vitest + Testing Library)
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
└── vite.config.js
```

### 1.4 Penyelarasan Rencana Awal (`README.md`) dengan Kontrak Backend Final

Antara dokumen rencana awal (`README.md`) dan spesifikasi final (PRD, SRS, dan SDD Backend) terdapat beberapa penyempurnaan arsitektur. Frontend **wajib mengikuti kontrak SDD Backend Final** sambil mempertahankan semangat organisasi folder dari `README.md`:

| Aspek                   | Rencana Awal (`README.md`)                                               | Desain Final (SRS & SDD Backend $\rightarrow$ SDD Frontend)                                                                          |
| ----------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Model Peran (`role`)    | 3 nilai enum: `ADMIN`, `PROSPECTIVE_TENANT`, `TENANT`                    | 2 nilai enum di DB: `ADMIN`, `USER`. Konteks **Penyewa** diturunkan dari flag `isActiveTenant` (keberadaan `Lease` `ACTIVE`) pada `/auth/login` dan `/auth/me`. |
| Pengelompokan `features/` | 17 folder terpisah (`kos`, `pricing`, `receipts`, `additional-services`, `service-bills`, `reports`, dll.) | Diringkas menjadi **12 modul domain** sejajar 1-ke-1 dengan `backend/src/modules/` (`rooms` menaungi tipe/harga/diskon/peraturan; `payments` menaungi bukti transaksi; `bills` menaungi master layanan & tagihan; `dashboard` menaungi laporan). |
| Peraturan Kos           | Merujuk file statis `public/documents/house-rules.pdf`                   | Diambil dinamis dari DB via `GET /api/v1/public/house-rules/latest` (berversi `version`), agar persetujuan (`RuleAcknowledgment`) selalu mengikat versi aktif. |
| Metode Pembayaran       | `payment_method = 'SIMULATION'`                                          | `paymentMethod` bernilai `TRANSFER_BANK` atau `EWALLET`, disertai flag `isSimulation: true` dan unggah berkas bukti bayar wajib (`BR-05`). |
| Penamaan Enum Status    | `NEEDS_REPAIR`, `IN_PROGRESS` (refund), `is_visible_to_tenant`           | Diselaraskan ke Prisma schema: `NEEDS_REVISION`, `UNDER_REVIEW` (refund), `ComplaintNote.isInternal`, serta status baru `PaymentStatus.CANCELLED` (pembatalan mandiri). |
| Keamanan Login & Akun   | Registrasi + login standar                                               | Ditambah mekanisme `mustChangePassword` pasca-reset password oleh Admin (`SRS-1.2`), penonaktifan akun bersyarat (`SRS-1.3`), dan cookie `HttpOnly` (`ekos_token`). |

---

## 2. Strategi Komunikasi API, Manajemen State, & Berkas

### 2.1 Konfigurasi Klien HTTP (`src/services/apiClient.js`)

Seluruh komunikasi ke Backend menggunakan base path `/api/v1` dengan kontrak respons standar dari SDD Backend Bagian 5.1:

- **Kredensial Cookie Wajib:** `apiClient` dikonfigurasi dengan `withCredentials: true` agar browser otomatis mengirimkan *HttpOnly Cookie* `ekos_token` pada setiap permintaan ke `http://localhost:4000/api/v1` (selaras dengan `cors({ origin: env.FRONTEND_URL, credentials: true })` pada `backend/src/app.js`).
- **Larangan Penyimpanan Token di Web Storage:** Frontend **dilarang** menyimpan token JWT di `localStorage` atau `sessionStorage` untuk meminimalkan risiko pencurian sesi melalui XSS (`NFR-01`).
- **Unggahan Multipart:** Permintaan yang membawa berkas (`POST /identity`, `POST /payments/*`, `POST /complaints`, `POST/PATCH /admin/rooms`) mengirim `FormData` dan membiarkan browser menetapkan header `Content-Type: multipart/form-data; boundary=...` secara otomatis.
- **Response Interceptor Global:**
  1. **Sukses (`2xx`):** Mengembalikan payload JSON `{ success: true, message, data, meta }`.
  2. **`401 Unauthorized`:** Menandakan token kedaluwarsa (`24h`), belum login, atau sesi dicabut seketika (akun `INACTIVE` atau password direset sehingga `tokenVersion` naik). Interceptor memicu callback *clear auth state*, mengosongkan cache TanStack Query sensitif, dan mengarahkan pengguna ke `/login` (kecuali jika sudah berada di rute publik/auth).
  3. **`403 Forbidden` dengan `error.code === 'PASSWORD_CHANGE_REQUIRED'`:** Memperbarui flag `mustChangePassword = true` di `AuthContext` dan langsung mengarahkan ke `/change-password`.
  4. **Error Lainnya (`400`, `403`, `404`, `409`, `429`, `500`):** Diteruskan melalui `error.util.js` untuk mengekstrak `error.code`, `error.message`, dan array `error.details` (`[{ path, message }]` dari `ZodError` backend) agar dapat dipetakan langsung ke pesan kesalahan per *field* pada formulir (`NFR-04`).

### 2.2 Arsitektur Manajemen State

| Kategori State | Solusi | Cakupan & Aturan Pengelolaan |
| --- | --- | --- |
| **Auth / Session State** | `AuthContext` (`src/context/AuthContext.jsx`) + React Query (`['auth', 'me']`) | Memuat sesi saat *app mount* via `GET /api/v1/auth/me`. Menyimpan `{ user, isActiveTenant, identityStatus, activeLease, unreadNotificationsCount, mustChangePassword, isLoading }`. Setelah login, logout, ganti password, persetujuan/batal sewa, atau baca notifikasi, query `['auth', 'me']` di-invalidate. |
| **Server State** | `@tanstack/react-query` | Seluruh data dari REST API (kamar, identitas, pembayaran, sewa, refund, tagihan, pengaduan, notifikasi, dashboard, laporan, audit). Default `staleTime: 30_000` (30 detik) untuk katalog/laporan dan `0` (selalu segar) untuk antrean admin, checkout, serta detail pembayaran/refund. |
| **Form State** | `react-hook-form` + `zod` | Validasi sinkron sebelum submit, menampilkan error per field dari Zod lokal maupun `error.details` server, serta menonaktifkan tombol submit selama mutasi berjalan (`isPending`) untuk mencegah pengiriman ganda (*double submit*). |
| **UI / Filter State** | React `useState` + URL `useSearchParams` | Filter pencarian, status, tipe, rentang tanggal, dan paginasi pada katalog kamar, laporan, dan audit log disinkronkan ke query string URL agar tahan *refresh* dan dapat dibagikan. |

**Konvensi Query Keys & Invalidasi Cache Penting:**

| Mutasi Pengguna / Admin | Query Keys yang Wajib Di-invalidate |
| --- | --- |
| `POST /identity` | `['auth', 'me']`, `['identity', 'me']` |
| `PATCH /admin/identities/:id/decision` | `['admin', 'identities']`, `['admin', 'dashboard']`, `['admin', 'audit-logs']` |
| `POST /payments/initial-rent` | `['auth', 'me']`, `['public', 'rooms']`, `['payments', 'me']` |
| `POST /payments/:id/cancel` | `['auth', 'me']`, `['public', 'rooms']`, `['payments', 'me']`, `['leases', 'me']`, `['bills', 'me']` |
| `PATCH /admin/payments/:id/decision` | `['admin', 'payments']`, `['admin', 'dashboard']`, `['admin', 'rooms']`, `['admin', 'leases']`, `['admin', 'bills']` |
| `POST /admin/leases/manual` | `['admin', 'leases']`, `['admin', 'rooms']`, `['admin', 'dashboard']`, `['admin', 'users']` |
| `POST /refunds` | `['refunds', 'me']`, `['payments', 'me']`, `['leases', 'me']` |
| `PATCH /admin/refunds/:id/status` | `['admin', 'refunds']`, `['admin', 'dashboard']`, `['admin', 'leases']`, `['admin', 'rooms']` |
| `PATCH /notifications/:id/read` / `read-all` | `['notifications', 'me']`, `['auth', 'me']` |

### 2.3 Pengelolaan Berkas Publik, Privat, & Ekspor Laporan (`src/services/fileService.js`)

1. **Foto Kamar (Publik):**
   - Diambil dari `VITE_PUBLIC_STORAGE_URL` (mis. `http://localhost:4000/storage/public/rooms/<filename>`). Ditampilkan langsung di tag `<img>` dengan fallback placeholder jika gambar gagal dimuat.
2. **Berkas Privat (`identities`, `payments`, `complaints`):**
   - Disajikan Backend melalui `GET /api/v1/files/:category/:filename` yang terautentikasi dan memiliki proteksi IDOR (`NFR-01`).
   - Hook `usePrivateFile(category, filename)` mengambil berkas via `apiClient.get('/files/...', { responseType: 'blob' })`, mengubahnya menjadi `URL.createObjectURL(blob)`, mendeteksi tipe konten (`image/*` ditampilkan di `<img>` dengan fitur *zoom*, `application/pdf` ditampilkan di `<iframe>` atau tombol buka tab baru + unduh), dan **wajib** memanggil `URL.revokeObjectURL` pada *cleanup* `useEffect` agar tidak terjadi kebocoran memori.
3. **Validasi Unggahan Pra-Kirim (`validation.util.js`):**
   - Memeriksa ukuran berkas $\le 5\text{ MB}$ (`5 * 1024 * 1024` byte) dan tipe MIME yang diizinkan (`image/jpeg`, `image/png`, serta `application/pdf` untuk dokumen identitas & bukti bayar; hanya `image/jpeg`, `image/png` untuk foto kamar & lampiran pengaduan sesuai SRS).
   - Validasi frontend hanya sebagai umpan balik instan; Backend tetap memvalidasi MIME + *magic bytes* secara ketat (`BR-05`, `NFR-01`).
4. **Unduhan Ekspor Laporan CSV / PDF:**
   - Memanggil `GET /api/v1/admin/reports/export` dengan `responseType: 'blob'`, membaca nama berkas dari header `Content-Disposition` (atau fallback `laporan-ekos-<tipe>-<tanggal>.<ext>`), lalu memicu unduhan otomatis di browser.

---

## 3. Desain Autentikasi, Otorisasi Sisi Klien, & Navigasi

### 3.1 Lima Kondisi Aktor pada Antarmuka

Antarmuka memetakan kondisi autentikasi dari `GET /api/v1/auth/me` ke 5 konteks operasional yang sesuai dengan PRD Bagian 3 dan SRS Bagian 1.1:

| Konteks UI | Kondisi Data Sesi (`AuthContext`) | Kemampuan UI Utama |
| --- | --- | --- |
| **1. Pengunjung** | `user === null` | Lihat beranda, katalog kamar, detail + preview harga, peraturan kos, login, register. |
| **2. Wajib Ganti Password** | `user !== null && user.mustChangePassword === true` | Terkunci hanya di `/change-password` + tombol Logout. Seluruh menu dan rute lain diblokir (`SRS-1.2`). |
| **3. Calon Penyewa (termasuk Mantan Penyewa)** | `user.role === 'USER' && !isActiveTenant` | Unggah/perbaiki identitas; setelah `identityStatus === 'APPROVED'` dapat memilih kamar `AVAILABLE` dan checkout sewa awal; melihat riwayat transaksi/bukti/refund/pengaduan (*read-only* bagi mantan penyewa), membatalkan pembayaran `PENDING_VERIFICATION` miliknya, membayar tagihan `UNPAID`/`OVERDUE`, serta membaca notifikasi portal. |
| **4. Penyewa Aktif** | `user.role === 'USER' && isActiveTenant === true` | Semua akses baca riwayat + melihat detail sewa aktif, mengajukan perpanjangan (termasuk saat identitas `NEEDS_REVISION`), mengajukan refund (sesuai syarat `BR-14`), membayar tagihan, membuat pengaduan baru, serta memperbarui identitas jika diminta admin (`NEEDS_REVISION`). Tombol "Sewa Kamar Baru" pada katalog dinonaktifkan (`BR-11`). |
| **5. Admin** | `user.role === 'ADMIN'` | Akses penuh ke Portal Admin (`/admin/*`): dashboard, kamar/tipe/harga/diskon/peraturan, verifikasi identitas & pembayaran, sewa & sewa manual, refund, layanan & tagihan, pengaduan, pengguna, laporan & ekspor, serta audit log. |

### 3.2 Arsitektur *Route Guards*

> [!IMPORTANT]
> *Route guards* pada Frontend hanya bertujuan meningkatkan pengalaman pengguna (*UX*) dan mencegah navigasi ke halaman yang tidak relevan. Seluruh otorisasi dan pencegahan IDOR tetap ditegakkan secara mutlak di sisi server (`NFR-01`).

1. **`ProtectedRoute` (`src/routes/ProtectedRoute.jsx`):**
   - Jika `isLoading === true`: tampilkan *full-page loading skeleton* (mencegah *flicker* redirect saat `GET /auth/me` masih berjalan).
   - Jika `!user`: redirect ke `/login` dengan menyimpan `state={{ from: location }}` agar setelah login kembali ke halaman tujuan.
   - Jika `user.mustChangePassword === true` dan `location.pathname !== '/change-password'`: paksa `<Navigate to="/change-password" replace />`.
2. **`RoleRoute` (`src/routes/RoleRoute.jsx`):**
   - Menerima properti opsional: `allowedRoles` (`['ADMIN']` atau `['USER']`), `requireActiveTenant` (`boolean`), `requireApprovedIdentity` (`boolean`), `forbidActiveTenant` (`boolean`).
   - Jika `user.role` tidak cocok: arahkan Admin ke `/admin` dan User ke `/portal`.
   - Jika `requireApprovedIdentity && identityStatus !== 'APPROVED'`: arahkan ke `/portal/identity` dengan pesan panduan (*"Selesaikan verifikasi identitas terlebih dahulu sebelum menyewa kamar."*).
   - Jika `forbidActiveTenant && isActiveTenant`: arahkan ke `/portal/lease` dengan pesan (*"Anda sudah memiliki sewa aktif."*).
   - Jika `requireActiveTenant && !isActiveTenant`: arahkan ke `/portal` dengan pesan informatif.

### 3.3 Peta Rute Aplikasi (*Route Map*)

Seluruh path terpusat di [`routePaths.js`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/src/routes/routePaths.js):

| Grup | Path | Komponen Halaman | Layout | Guard / Akses |
| --- | --- | --- | --- | --- |
| **Publik** | `/` | `HomePage` | `PublicLayout` | Semua aktor |
| | `/rooms` | `RoomCatalogPage` | `PublicLayout` | Semua aktor |
| | `/rooms/:id` | `RoomDetailPage` | `PublicLayout` | Semua aktor |
| | `/house-rules` | `HouseRulesPage` | `PublicLayout` | Semua aktor |
| **Auth** | `/login` | `LoginPage` | `PublicLayout` | Guest only (redirect jika sudah login) |
| | `/register` | `RegisterPage` | `PublicLayout` | Guest only |
| | `/change-password` | `ChangePasswordPage` | `PublicLayout` | `ProtectedRoute` (wajib saat `mustChangePassword = true`) |
| **Portal Pengguna** | `/portal` | `PortalDashboardPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/identity` | `IdentityVerificationPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/checkout/:roomId` | `CheckoutRoomPage` | `PortalLayout` | `ProtectedRoute` + `USER` + `requireApprovedIdentity` + `forbidActiveTenant` |
| | `/portal/lease` | `MyLeasePage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/lease/renew` | `RenewalPage` | `PortalLayout` | `ProtectedRoute` + `USER` + `requireActiveTenant` |
| | `/portal/payments` | `MyPaymentsPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/payments/:id/receipt` | `ReceiptPage` | `PortalLayout` | `ProtectedRoute` (`USER` pemilik / `ADMIN`) |
| | `/portal/refunds` | `MyRefundsPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/bills` | `MyBillsPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/complaints` | `MyComplaintsPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| | `/portal/notifications` | `NotificationsPage` | `PortalLayout` | `ProtectedRoute` + `USER` |
| **Portal Admin** | `/admin` | `AdminDashboardPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/rooms` | `AdminRoomsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/pricing` | `AdminPricingPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/house-rules` | `AdminHouseRulesPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/identities` | `AdminIdentitiesPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/payments` | `AdminPaymentsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/leases` | `AdminLeasesPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/refunds` | `AdminRefundsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/bills` | `AdminBillsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/complaints` | `AdminComplaintsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/users` | `AdminUsersPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/reports` | `AdminReportsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |
| | `/admin/audit-logs` | `AdminAuditLogsPage` | `AdminLayout` | `ProtectedRoute` + `ADMIN` |

### 3.4 Desain Layout & Responsivitas (`NFR-05`)

- **`PublicLayout`:** Topbar tetap (*sticky*) berisi logo E-Kos, menu (Beranda, Katalog Kamar, Peraturan Kos), dan tombol Masuk/Daftar (atau tombol menuju Portal/Admin jika sudah login) + Footer informasi kos. Di seluler (`< 768px`), menu beralih ke *hamburger drawer*.
- **`PortalLayout`:** Sidebar kiri di desktop (`>= 1024px`) dan *collapsible drawer* di tablet/seluler (`360px–1023px`), disertai header atas dengan indikator status peran (*Calon Penyewa* / *Penyewa Aktif*), ikon lonceng notifikasi dengan *counter unread*, dan tombol Logout.
- **`AdminLayout`:** Sidebar navigasi terkelompok berdasarkan prioritas kerja (Operasional: Dashboard, Identitas, Pembayaran, Refund, Pengaduan; Kelola Kos: Kamar & Tipe, Harga & Diskon, Peraturan, Sewa & Manual, Layanan & Tagihan; Sistem: Pengguna, Laporan, Audit Log). Tabel data menggunakan kontainer *horizontal scroll* aman di seluler atau beralih ke tampilan kartu ringkas pada lebar `< 640px`.

---

## 4. Desain Sistem UI, Pemetaan Enum, & Konvensi Tampilan

### 4.1 Design Tokens & Styling CSS

Styling menggunakan CSS modular dengan *Design Tokens* di [`tokens.css`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/src/styles/tokens.css), base reset di [`global.css`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/src/styles/global.css), dan stylesheet cetak di [`print.css`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/src/styles/print.css):

- **Breakpoints Standar:** Mobile (`360px`), Tablet (`768px`), Desktop (`1024px`), Wide Desktop (`1280px`).
- **Cetak Bukti Transaksi (`print.css`):** Menyembunyikan sidebar, navbar, dan tombol aksi (`.no-print`) sehingga saat pengguna menekan "Unduh / Cetak Bukti" (`window.print()`), hasil cetak/PDF hanya memuat kartu bukti transaksi resmi beserta label **"TRANSAKSI SIMULASI (MVP)"**.

### 4.2 Komponen Reusable Inti

| Komponen | Lokasi | Fungsi & Ketentuan Wajib |
| --- | --- | --- |
| `SimulationBanner` | `components/feedback/` | Banner/badge eksplisit bertuliskan *"Mode Simulasi Pembayaran (MVP) — Tidak ada transaksi uang sungguhan"* (`NFR-09`). **Wajib tampil** di halaman checkout sewa awal, perpanjangan, bayar tagihan, detail pembayaran, bukti transaksi, dan halaman refund. |
| `PrivateFileViewer` | `components/feedback/` | Menampilkan pratinjau gambar (JPG/PNG) atau PDF yang diambil via `usePrivateFile`, lengkap dengan tombol unduh dan penanganan error `403`/`404`. |
| `FileUpload` | `components/ui/` | Input unggah berkas dengan *drag-and-drop*, pratinjau nama & ukuran, validasi tipe & batas 5 MB instan, serta tombol hapus pilihan berkas. |
| `StatusBadge` | `components/ui/` | Merender label Bahasa Indonesia dan warna semantik berdasarkan pemetaan enum di Bagian 4.3. |
| `OverdueReviewBadge` | `components/feedback/` | Menampilkan badge merah **"Terlambat ditinjau"** ketika `isOverdueReview === true` ($> 24$ jam untuk verifikasi identitas/pembayaran, $> 48$ jam untuk refund). |
| `ConfirmDialog` | `components/feedback/` | Modal konfirmasi aksi kritikal (batal mandiri pembayaran, tolak pembayaran/identitas dengan alasan wajib, nonaktifkan akun, batalkan tagihan). |

### 4.3 Pemetaan Enum Backend $\rightarrow$ Label UI & Warna Badge

Seluruh nilai enum didefinisikan di [`enums.js`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/src/constants/enums.js) agar sinkron 100% dengan `prisma/schema.prisma`:

| Entitas | Nilai Enum Backend | Label UI (Bahasa Indonesia) | Varian Warna |
| --- | --- | --- | --- |
| `AccountStatus` | `ACTIVE` / `INACTIVE` | Aktif / Nonaktif | `success` / `danger` |
| `IdentityStatus` | `NOT_UPLOADED` / `PENDING_VERIFICATION` / `NEEDS_REVISION` / `APPROVED` / `REJECTED_FINAL` | Belum Diunggah / Menunggu Verifikasi / Perlu Perbaikan / Disetujui / Ditolak Final | `neutral` / `info` / `warning` / `success` / `danger` |
| `RoomStatus` | `AVAILABLE` / `LOCKED` / `OCCUPIED` / `MAINTENANCE` | Tersedia / Terkunci / Terisi / Dalam Perawatan | `success` / `warning` / `info` / `neutral` |
| `LeaseStatus` | `ACTIVE` / `ENDED` / `CANCELLED` | Aktif / Berakhir / Dibatalkan | `success` / `neutral` / `danger` |
| `PaymentType` | `INITIAL_RENT` / `RENEWAL` / `SERVICE_BILL` | Sewa Awal / Perpanjangan / Tagihan Layanan | `info` / `info` / `neutral` |
| `PaymentMethod` | `TRANSFER_BANK` / `EWALLET` | Transfer Bank (Simulasi) / Dompet Digital (Simulasi) | `neutral` |
| `PaymentStatus` | `PENDING_VERIFICATION` / `APPROVED` / `REJECTED` / `CANCELLED` | Menunggu Verifikasi / Disetujui / Ditolak / Dibatalkan | `warning` / `success` / `danger` / `neutral` |
| `RefundStatus` | `PENDING_REVIEW` / `UNDER_REVIEW` / `APPROVED` / `REJECTED` / `COMPLETED` | Menunggu Tinjauan / Sedang Ditinjau / Disetujui / Ditolak / Selesai | `warning` / `info` / `success` / `danger` / `success` |
| `BillStatus` | `UNPAID` / `OVERDUE` / `PENDING_VERIFICATION` / `PAID` / `CANCELLED` | Belum Dibayar / Terlambat / Menunggu Verifikasi / Lunas / Dibatalkan | `warning` / `danger` / `info` / `success` / `neutral` |
| `ComplaintStatus` | `SUBMITTED` / `IN_PROGRESS` / `RESOLVED` | Diajukan / Diproses / Selesai | `info` / `warning` / `success` |

### 4.4 Konvensi Format Rupiah, Waktu WIB, & Masking Privasi

1. **Mata Uang (`currency.util.js`):**
   - Format tampilan: `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` (contoh: `Rp 1.500.000`).
   - Fungsi *preview* kalkulasi sewa (`previewTotalRent`) memakai rumus identik Backend (`BR-03`):
     $$\text{total} = \left\lfloor \text{monthlyPrice} \times \text{durationMonths} \times \left(1 - \frac{\text{discountPercent}}{100}\right) + 0.5 \right\rfloor$$
   - Nilai ini hanya untuk pratinjau instan di UI; nilai final tetap dihitung dan dikunci oleh Backend saat transaksi dibuat.
2. **Tanggal & Waktu (`date.util.js`):**
   - Seluruh tampilan waktu mencantumkan penanda zona waktu **WIB** (contoh: `12 Des 2026, 14:30 WIB`) dengan konversi eksplisit ke `Asia/Jakarta` agar konsisten meskipun zona waktu perangkat pengguna bukan WIB.
   - Tanggal kalender murni (`startDate`, `endDate`, `dueDate`) ditampilkan dalam format `dd MMM yyyy` (contoh: `31 Jan 2027`).
3. **Privasi Nomor Tujuan Refund (`NFR-02`):**
   - Pada daftar/riwayat milik Penyewa maupun Admin, Frontend menampilkan nilai *masked* dari API (`******1234`).
   - Nomor tujuan penuh hanya ditampilkan pada layar/modal detail pemrosesan Admin (`GET /api/v1/admin/refunds/:id`), tanpa pernah dicetak ke `console.log`.

---

## 5. Spesifikasi Desain Modul Fitur & Integrasi REST API

Setiap modul di bawah ini merinci halaman, endpoint SDD Backend yang dikonsumsi, aturan UI, serta validasi agar implementasi tim Frontend dan Backend selaras 100%.

### 5.1 Modul Autentikasi (`features/auth/`) — `FR-01`, `SRS-1.1`, `SRS-1.2`

- **Halaman:** `LoginPage` (`/login`), `RegisterPage` (`/register`), `ChangePasswordPage` (`/change-password`).
- **Endpoint:**
  - `POST /auth/register` (`name`, `email`, `password`)
  - `POST /auth/login` (`email`, `password`)
  - `POST /auth/logout`
  - `GET /auth/me`
  - `POST /auth/change-password` (`newPassword`, `confirmPassword`)
- **Alur & Aturan UI:**
  - Registrasi tidak memerlukan verifikasi email; setelah sukses mengarahkan ke `/login` atau langsung masuk sesuai respons backend.
  - Setelah login sukses: jika `mustChangePassword === true`, langsung arahkan ke `/change-password` dengan banner wajib (*"Kata sandi Anda baru saja direset oleh admin. Buat kata sandi baru untuk melanjutkan."*). Jika `false`, arahkan `ADMIN` ke `/admin` dan `USER` ke `/portal` (atau halaman tujuan sebelumnya).
  - Halaman `ChangePasswordPage` hanya menampilkan form ganti password dan tombol Logout; seluruh navigasi lain disembunyikan selama `mustChangePassword === true`.
  - Tampilkan pesan jelas untuk akun `Nonaktif`, email duplikat, atau kredensial salah sesuai `SRS-1.1`.

### 5.2 Modul Katalog Kos, Kamar, Harga, Diskon, & Peraturan (`features/rooms/`) — `FR-02`, `FR-03`, `SRS-2.1`, `SRS-2.2`

- **Halaman Publik:** `HomePage` (`/`), `RoomCatalogPage` (`/rooms`), `RoomDetailPage` (`/rooms/:id`), `HouseRulesPage` (`/house-rules`).
- **Halaman Admin:** `AdminRoomsPage` (`/admin/rooms`), `AdminPricingPage` (`/admin/pricing`), `AdminHouseRulesPage` (`/admin/house-rules`).
- **Endpoint:**
  - Publik: `GET /public/rooms`, `GET /public/rooms/:id`, `GET /public/house-rules/latest`.
  - Admin: `POST/PATCH /admin/room-types` (`/:id`), `POST/PATCH /admin/rooms` (`/:id`), `PUT /admin/pricing/:roomTypeId`, `PUT /admin/discounts`, `POST /admin/house-rules`.
- **Aturan UI Katalog & Detail Kamar:**
  - Menampilkan galeri foto kamar, tipe, daftar fasilitas, harga bulanan, diskon 6 & 12 bulan, status kamar (`Tersedia`, `Terkunci`, `Terisi`, `Dalam Perawatan`), dan kalkulator *preview* durasi (`1`, `6`, `12` bulan) beserta rincian harga bulat.
  - **Aturan Tombol "Sewa Kamar" (`SRS-2.1`):**
    - Jika kamar bukan `AVAILABLE`: tombol nonaktif dengan keterangan status kamar.
    - Jika belum login: tombol mengarahkan ke `/login` (dengan teks *"Masuk untuk Menyewa"*).
    - Jika login sebagai `USER` namun `identityStatus !== 'APPROVED'`: tampilkan tombol/banner menuju `/portal/identity` (*"Verifikasi identitas diperlukan sebelum menyewa"*).
    - Jika `isActiveTenant === true`: tombol nonaktif dengan keterangan *"Anda sudah memiliki sewa aktif"* (`BR-11`).
    - Jika `ADMIN`: tombol sewa disembunyikan (diganti tautan kelola kamar).
    - Hanya aktif mengarah ke `/portal/checkout/:roomId` bila kamar `AVAILABLE`, `USER`, `identityStatus === 'APPROVED'`, dan `!isActiveTenant`.
- **Aturan UI Admin:**
  - Pada form ubah status kamar, dropdown hanya menyediakan opsi `AVAILABLE` dan `MAINTENANCE`; status `LOCKED` tidak dapat dipilih manual, dan kontrol status dikunci (*disabled*) apabila kamar sedang `LOCKED` atau memiliki sewa `ACTIVE` (`SRS-2.2`).
  - Pada halaman Peraturan Kos Admin, menampilkan versi aktif saat ini (`version`) dan peringatan bahwa menyimpan peraturan baru akan membuat versi baru (`version + 1`) tanpa mengubah persetujuan historis.

### 5.3 Modul Verifikasi Identitas (`features/identities/`) — `FR-04`, `FR-05`, `SRS-3.1`, `SRS-3.2`

- **Halaman:** `IdentityVerificationPage` (`/portal/identity`), `AdminIdentitiesPage` (`/admin/identities`).
- **Endpoint:**
  - Pengguna: `GET /identity/me`, `POST /identity` (`multipart`: `fullName`, `phoneNumber`, `idNumber`, `documentFile`).
  - Admin: `GET /admin/identities`, `PATCH /admin/identities/:id/decision`.
- **Aturan UI Portal Pengguna:**
  - Menampilkan status terkini (`StatusBadge`), alasan penolakan & `fixInstruction` (jika `NEEDS_REVISION` atau `REJECTED_FINAL`), pratinjau dokumen terakhir melalui `PrivateFileViewer`, serta daftar riwayat unggahan (`version`).
  - Form unggah/unggah ulang tampil hanya bila status `NOT_UPLOADED` atau `NEEDS_REVISION` (termasuk bagi Penyewa Aktif yang diminta pembaruan identitas oleh Admin, disertai catatan penenang bahwa sewa aktif tidak terganggu sesuai `BR-08`).
  - Jika `REJECTED_FINAL`: sembunyikan form unggah dan tampilkan pesan *"Identitas Anda ditolak final. Silakan hubungi admin secara langsung."* (`K-04`).
- **Aturan UI Admin:**
  - Daftar antrean menampilkan nama, nomor identitas, lama menunggu, badge **"Terlambat ditinjau"** jika $> 24$ jam, serta **Penanda Risiko BR-11** secara mencolok:
    - Badge bahaya jika `isIdNumberInActiveLease === true` (*"Nomor identitas sedang dipakai pada sewa aktif lain"*).
    - Badge peringatan jika `isIdNumberFromRiskyAccount === true` (*"Nomor identitas pernah tercatat pada akun Ditolak Final / Nonaktif"*).
  - Modal tinjau menampilkan dokumen via `PrivateFileViewer` dan opsi keputusan:
    - `APPROVED` (alasan opsional),
    - `NEEDS_REVISION` (wajib isi `reason` & `fixInstruction`),
    - `REJECTED_FINAL` (wajib isi `reason` + konfirmasi ganda karena bersifat terminal).
  - Pada daftar identitas berstatus `APPROVED`, Admin juga memiliki aksi **"Minta Pembaruan"** (`APPROVED` $\rightarrow$ `NEEDS_REVISION`, wajib `reason`).

### 5.4 Modul Pembayaran Simulasi, Pembatalan Mandiri, & Bukti (`features/payments/`) — `FR-06` s.d. `FR-11`, `SRS-4.1` s.d. `SRS-4.5`

- **Halaman:** `CheckoutRoomPage` (`/portal/checkout/:roomId`), `MyPaymentsPage` (`/portal/payments`), `ReceiptPage` (`/portal/payments/:id/receipt`), `AdminPaymentsPage` (`/admin/payments`).
- **Endpoint:**
  - Pengguna: `POST /payments/initial-rent`, `POST /payments/:id/cancel`, `GET /payments/me`, `GET /payments/:id/receipt`.
  - Admin: `GET /admin/payments`, `PATCH /admin/payments/:id/decision`.
- **Alur UI `CheckoutRoomPage`:**
  1. Tampilkan **`SimulationBanner`** (`NFR-09`) di bagian atas halaman.
  2. Tampilkan ringkasan kamar terpilih, pilihan durasi (`1`, `6`, `12` bulan), dan rincian biaya otomatis yang tidak dapat diubah: Harga Bulanan, Jumlah Bulan, Diskon (%), dan **Total Sewa Bulat (IDR)**.
  3. Tampilkan teks Peraturan Kos versi aktif (`GET /public/house-rules/latest`) beserta checkbox wajib **"Saya telah membaca dan menyetujui Peraturan Kos versi X"** (`BR-15`). Tombol kirim tetap nonaktif sebelum checkbox dicentang.
  4. Pilihan metode simulasi (`TRANSFER_BANK` / `EWALLET`) + komponen `FileUpload` bukti pembayaran (JPG/PNG/PDF, maks. 5 MB).
  5. Saat klik **"Kirim Pembayaran"**, kirim satu *multipart request* ke `POST /payments/initial-rent`. Tampilkan *loading state* penuh agar pengguna tidak klik dua kali.
  6. **Penanganan Error Konkurensi & BR-11:**
     - `409 ROOM_UNAVAILABLE`: tampilkan alert jelas & tombol kembali ke `/rooms` untuk memilih kamar lain.
     - `409 IDENTITY_NUMBER_IN_USE`: tampilkan pesan *"Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin."*
     - Transaksi ganda `PENDING_VERIFICATION`: tampilkan tautan menuju `/portal/payments` agar pengguna bisa menunggu atau membatalkan transaksi sebelumnya.
- **Alur UI `MyPaymentsPage` & Pembatalan Mandiri:**
  - Menampilkan seluruh riwayat percobaan pembayaran (termasuk yang `REJECTED` dan `CANCELLED`, *read-only* bagi mantan penyewa).
  - Untuk transaksi berstatus `PENDING_VERIFICATION`, tampilkan tombol **"Batalkan Pembayaran"** yang membuka `ConfirmDialog` menjelaskan efek pembatalan (kamar kembali Tersedia / tagihan kembali Belum Dibayar atau Terlambat / perpanjangan lewat batas mengakhiri sewa) sebelum memanggil `POST /payments/:id/cancel`.
  - Setiap baris transaksi menyediakan tautan **"Lihat Bukti"** ke `/portal/payments/:id/receipt` dan tombol pratinjau bukti bayar yang diunggah.
- **Alur UI `ReceiptPage` (`BR-13`):**
  - Memuat `GET /payments/:id/receipt` dan menampilkan: Nomor Bukti, Kode Transaksi, Waktu Pencatatan (WIB), Jenis Transaksi, Keterangan (kamar & periode untuk sewa), Metode Simulasi, Nominal Bulat (IDR), Status Terkini, serta watermark/banner tegas **"TRANSAKSI SIMULASI (MVP)"**.
  - Tombol **"Cetak / Simpan PDF"** memanggil `window.print()` memanfaatkan `print.css`.
- **Alur UI `AdminPaymentsPage`:**
  - Filter jenis (`INITIAL_RENT`, `RENEWAL`, `SERVICE_BILL`) dan status, default menyorot antrean `PENDING_VERIFICATION`.
  - Setiap baris menampilkan lama menunggu dan `OverdueReviewBadge` jika `isOverdueReview === true` ($> 24$ jam).
  - Modal verifikasi memuat rincian nominal tagihan, pratinjau berkas bukti bayar via `PrivateFileViewer`, tombol **"Setujui"**, dan tombol **"Tolak"** dengan pilihan wajib 3 alasan sah (`Bukti tidak terbaca`, `Nominal tidak sesuai`, `Bukti tidak valid`, sesuai `SRS-4.4`).

### 5.5 Modul Sewa Aktif, Perpanjangan, & Sewa Manual (`features/leases/`) — `FR-16`, `FR-17`, `FR-21`, `SRS-5.1`, `SRS-6.1`

- **Halaman:** `MyLeasePage` (`/portal/lease`), `RenewalPage` (`/portal/lease/renew`), `AdminLeasesPage` (`/admin/leases`).
- **Endpoint:**
  - Pengguna: `GET /leases/me`, `POST /payments/renewal`.
  - Admin: `GET /admin/leases`, `POST /admin/leases/manual`.
- **Aturan UI Portal Penyewa:**
  - `MyLeasePage` menampilkan kartu Sewa Aktif (nomor & tipe kamar, tanggal mulai, tanggal akhir WIB, sisa hari, penanda *"Dibuat Manual"* jika `isManual === true`, riwayat perpanjangan) dan daftar riwayat sewa terdahulu (`Berakhir` / `Dibatalkan`).
  - Tombol **"Perpanjang Sewa"** hanya aktif bila sewa `ACTIVE`, hari ini $\le$ `endDate` (WIB), tidak ada transaksi `RENEWAL` `PENDING_VERIFICATION`, dan tidak ada refund `PENDING_REVIEW`/`UNDER_REVIEW` (jika diblokir, tampilkan penjelasan spesifik alasannya). Tetap diizinkan meski status identitas `NEEDS_REVISION` (`BR-08`).
  - `RenewalPage` memuat `SimulationBanner`, pilihan durasi (`1`, `6`, `12` bulan) dengan preview harga terkini, estimasi tanggal akhir baru, checkbox persetujuan peraturan kos versi terbaru (`K-10`), metode simulasi, dan unggah bukti bayar.
- **Aturan UI Admin (`AdminLeasesPage` & Buat Sewa Manual):**
  - Tabel daftar sewa dengan filter status (`ACTIVE`, `ENDED`, `CANCELLED`) dan badge **"Dibuat Manual"** (`isManual`).
  - Modal **"Buat Sewa Manual"** (`SRS-5.1`):
    - Pemilih Pengguna (hanya menampilkan atau memvalidasi akun `ACTIVE` dengan identitas `APPROVED` tanpa sewa aktif),
    - Pemilih Kamar (hanya kamar `AVAILABLE`),
    - Input `startDate` (`max = todayWIB`, tidak boleh masa depan) dan `endDate` (`min = max(todayWIB, startDate)`),
    - Keterangan bahwa sewa langsung `ACTIVE` tanpa transaksi pembayaran dan tercatat di `AuditLog`.

### 5.6 Modul Refund (`features/refunds/`) — `FR-12`, `FR-13`, `SRS-7.1`, `SRS-7.2`

- **Halaman:** `MyRefundsPage` (`/portal/refunds`), `AdminRefundsPage` (`/admin/refunds`).
- **Endpoint:**
  - Pengguna: `GET /refunds/me`, `POST /refunds`.
  - Admin: `GET /admin/refunds`, `GET /admin/refunds/:id`, `PATCH /admin/refunds/:id/status`.
- **Aturan UI Portal Penyewa:**
  - Menampilkan `SimulationBanner` (refund MVP berupa simulasi pencatatan status).
  - Daftar riwayat pengajuan refund menampilkan nomor tujuan dalam format *masked* (`******1234`), status, alasan keputusan admin, dan keterangan percobaan (`Percobaan ke-1` / `Pengajuan Ulang ke-2`). Mantan penyewa hanya melihat daftar (*read-only*).
  - Tombol **"Ajukan Refund"** muncul pada transaksi sewa yang memenuhi syarat (`INITIAL_RENT` non-manual tanpa perpanjangan `APPROVED`/`PENDING_VERIFICATION`, atau `RENEWAL` terbaru) dalam jendela **24 jam sejak `approvedAt`**, dengan countdown sisa waktu pengajuan.
  - Tombol **"Ajukan Ulang Refund (1x)"** muncul hanya pada refund percobaan ke-1 yang berstatus `REJECTED` dan masih dalam **24 jam sejak `decidedAt`**.
  - Form refund: `reason` (min. 10 karakter), `destinationType` (`BANK` / `EWALLET`), `destinationNumber` (digit 6–30 karakter), `destinationAccountName` (2–100 karakter).
- **Aturan UI Admin:**
  - Daftar antrean menampilkan `OverdueReviewBadge` jika `isOverdueReview === true` ($> 48$ jam) dan nomor tujuan dalam kondisi *masked*.
  - Saat Admin membuka detail (`GET /admin/refunds/:id`), tampilkan nomor tujuan lengkap khusus pada modal pemrosesan beserta tombol transisi sesuai state machine:
    - `PENDING_REVIEW` $\rightarrow$ **"Mulai Tinjau"** (`UNDER_REVIEW`),
    - `PENDING_REVIEW` / `UNDER_REVIEW` $\rightarrow$ **"Setujui Refund"** (`APPROVED`, dengan peringatan efek: membatalkan sewa awal & membebaskan kamar, atau mengurangi bulan akumulasi perpanjangan),
    - `PENDING_REVIEW` / `UNDER_REVIEW` $\rightarrow$ **"Tolak Refund"** (`REJECTED`, wajib memilih/mengisi alasan **data tujuan tidak valid** sesuai `K-11`),
    - `APPROVED` $\rightarrow$ **"Tandai Selesai"** (`COMPLETED`).

### 5.7 Modul Layanan Tambahan & Tagihan (`features/bills/`) — `FR-14`, `SRS-8.1`, `SRS-8.2`

- **Halaman:** `MyBillsPage` (`/portal/bills`), `AdminBillsPage` (`/admin/bills`).
- **Endpoint:**
  - Pengguna: `GET /bills/me`, `POST /payments/service-bills/:billId`.
  - Admin: `GET/POST/PATCH /admin/services` (`/:id`), `GET/POST /admin/bills`, `PATCH /admin/bills/:id/cancel`.
- **Aturan UI Portal Pengguna (Penyewa & Mantan Penyewa):**
  - Daftar tagihan menampilkan nama layanan, periode, jatuh tempo (WIB), nominal bulat, dan status (`Belum Dibayar`, `Terlambat`, `Menunggu Verifikasi`, `Lunas`, `Dibatalkan`).
  - Tombol **"Bayar Tagihan"** tersedia untuk status `UNPAID` atau `OVERDUE` (termasuk bagi mantan penyewa), membuka modal pembayaran simulasi (`SimulationBanner`, metode simulasi, `FileUpload` bukti bayar) **tanpa** checkbox persetujuan peraturan kos (`K-10`).
- **Aturan UI Admin:**
  - Dua tab: **Master Layanan Tambahan** (CRUD nama layanan, tarif default integer, siklus, wajib/opsional, aktif/nonaktif) dan **Daftar Tagihan** (buat tagihan baru bagi penyewa aktif, filter status).
  - Tombol **"Batalkan Tagihan"** hanya aktif pada status `UNPAID` atau `OVERDUE` (dinonaktifkan jika `PENDING_VERIFICATION` dengan tooltip *"Tolak pembayaran terlebih dahulu sebelum membatalkan tagihan"*), membuka modal wajib isi `cancelReason`.

### 5.8 Modul Pengaduan (`features/complaints/`) — `FR-15`, `SRS Modul 9`

- **Halaman:** `MyComplaintsPage` (`/portal/complaints`), `AdminComplaintsPage` (`/admin/complaints`).
- **Endpoint:**
  - Pengguna: `GET /complaints/me`, `POST /complaints` (`multipart`: `title`, `description`, `attachment` opsional).
  - Admin: `GET /admin/complaints`, `PATCH /admin/complaints/:id`.
- **Aturan UI:**
  - Tombol **"Buat Pengaduan"** hanya tampil untuk Penyewa Aktif; mantan penyewa hanya melihat riwayat (*read-only*).
  - Detail pengaduan menampilkan lampiran gambar via `PrivateFileViewer` dan kronologi catatan tindak lanjut (bagi pengguna hanya catatan `isInternal === false`; bagi Admin seluruh catatan dengan badge penanda **"Internal — Tidak Terlihat Penyewa"** untuk `isInternal === true`).
  - Pada sisi Admin, transisi status hanya maju (`SUBMITTED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED`). Jika sudah `RESOLVED`, kontrol perubahan status dikunci (tidak ada *reopen* sesuai `BR-17`).

### 5.9 Modul Notifikasi Portal (`features/notifications/`) — `FR-18`, `SRS Modul 10`

- **Komponen & Halaman:** `NotificationBell` (header `PortalLayout`), `NotificationsPage` (`/portal/notifications`).
- **Endpoint:** `GET /notifications/me`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`.
- **Aturan UI:**
  - Ikon lonceng menampilkan *badge* jumlah notifikasi belum dibaca dari `AuthContext`.
  - Membedakan visual notifikasi belum dibaca vs sudah dibaca, menampilkan pengingat masa sewa (H-7 / H-3), tagihan jatuh tempo/terlambat, serta perubahan status identitas, pembayaran, refund, pengaduan, dan sewa manual.
  - Tombol **"Tandai Semua Dibaca"** dan klik satuan yang menandai baca lalu mengarahkan ke halaman detail terkait berdasarkan `type` dan `referenceId`.

### 5.10 Modul Dashboard Admin, Laporan, & Ekspor (`features/dashboard/`) — `FR-19`, `FR-20`, `SRS Modul 10`

- **Halaman:** `AdminDashboardPage` (`/admin`), `AdminReportsPage` (`/admin/reports`).
- **Endpoint:** `GET /admin/dashboard`, `GET /admin/reports`, `GET /admin/reports/export`.
- **Komponen Utama `AdminDashboardPage`:**
  1. **Ringkasan Kamar (4 Kartu Status):** `Tersedia`, `Terkunci` (menampilkan daftar kamar terkunci + durasi lama terkunci secara jelas), `Terisi`, `Dalam Perawatan`, plus total **Penyewa Aktif**.
  2. **Antrean Prioritas Memerlukan Tindakan:**
     - Identitas `Menunggu Verifikasi` & `Perlu Perbaikan` (badge **"Terlambat ditinjau"** $> 24$ jam),
     - Pembayaran `Menunggu Verifikasi` (badge **"Terlambat ditinjau"** $> 24$ jam),
     - Refund `Menunggu Tinjauan` & `Sedang Ditinjau` (badge **"Terlambat ditinjau"** $> 48$ jam),
     - Pengaduan belum `Selesai`,
     - Tagihan `Belum Dibayar` & `Terlambat`.
  3. **Pengawasan Sewa & Kamar:** Daftar sewa yang mendekati tanggal akhir serta daftar **kamar dari sewa `Berakhir` yang statusnya masih `Terisi`** (dengan tombol cepat menuju kelola kamar untuk mengubah ke `Tersedia` / `Dalam Perawatan` sesuai `BR-19`).
  4. **Ringkasan Transaksi per Periode** (membedakan sewa dari aplikasi vs sewa manual).
- **Komponen Utama `AdminReportsPage`:**
  - Filter sesuai `K-14`: `reportType` (Transaksi, Pembayaran, Refund, Tagihan, Sewa, Pengaduan), `dateFrom`, `dateTo`, `type`, dan `status`.
  - Tabel pratinjau laporan (termasuk kolom penanda **`Dibuat Manual`** pada laporan sewa) + tombol **"Ekspor CSV"** dan **"Ekspor PDF"** yang memanggil `GET /admin/reports/export?format=csv|pdf&...`.

### 5.11 Modul Manajemen Pengguna (`features/users/`) & Audit Log (`features/audit/`) — `FR-01`, `FR-20`, `SRS-1.2`, `SRS-1.3`

- **Halaman:** `AdminUsersPage` (`/admin/users`), `AdminAuditLogsPage` (`/admin/audit-logs`).
- **Endpoint:**
  - Pengguna: `GET /admin/users`, `POST /admin/users/:id/reset-password`, `PATCH /admin/users/:id/status`.
  - Audit: `GET /admin/audit-logs`.
- **Aturan UI `AdminUsersPage`:**
  - Pencarian nama/email dan filter status akun (`ACTIVE`/`INACTIVE`) serta peran.
  - **Modal Reset Password:** Setelah konfirmasi, tampilkan `temporaryPassword` dari respons API **satu kali saja** lengkap dengan tombol **"Salin Kata Sandi"** dan peringatan merah *"Simpan atau berikan kata sandi sementara ini kepada pengguna sekarang. Setelah modal ditutup, kata sandi tidak dapat dilihat kembali."*
  - **Toggle Nonaktifkan / Aktifkan Akun:** Memerlukan `ConfirmDialog`. Jika ditolak Backend (`400`/`409` karena masih ada sewa aktif, pembayaran pending, atau refund belum final), tampilkan pesan spesifik dari server (`SRS-1.3`).
- **Aturan UI `AdminAuditLogsPage`:**
  - Tabel *read-only* (*append-only*) dengan filter `entityType`, `action`, `actorId`, `dateFrom`, dan `dateTo`, menampilkan waktu (WIB), pelaku (nama admin/pengguna atau `SYSTEM` jika `actorId === null`), jenis aksi, entitas target, dan detail `metadata` yang aman (tanpa data sensitif).

---

## 6. Penanganan Error, Validasi Client-Side, & Kesiapan Tahap Lanjutan

### 6.1 Pemetaan Kode Error Backend ke Umpan Balik UI

Format error dari `backend/src/middlewares/error.middleware.js` adalah `{ success: false, error: { code, message, details } }`. Helper `error.util.js` memetakan setiap kode error sebagai berikut:

| HTTP | `error.code` | Perilaku & Umpan Balik Frontend |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Petakan `details` (`[{ path, message }]`) ke error *field* React Hook Form (`setError`) + tampilkan ringkasan alert. |
| `400` | `FILE_TOO_LARGE` / `UPLOAD_ERROR` | Tampilkan pesan spesifik di bawah komponen `FileUpload` (*"Ukuran berkas maksimal 5 MB..."*). |
| `401` | `UNAUTHORIZED` | Bersihkan `AuthContext` dan redirect ke `/login` dengan notifikasi *"Sesi Anda telah berakhir, silakan masuk kembali."* |
| `403` | `PASSWORD_CHANGE_REQUIRED` | Redirect paksa ke `/change-password`. |
| `403` | `FORBIDDEN` | Tampilkan halaman/alert *Akses Ditolak* tanpa membocorkan detail entitas (mendukung proteksi IDOR). |
| `404` | `NOT_FOUND` | Tampilkan komponen `EmptyState` / halaman 404 dengan tombol kembali. |
| `409` | `ROOM_UNAVAILABLE` | Tampilkan alert merah jelas pada checkout + tombol **"Pilih Kamar Lain"** ke `/rooms` + invalidate katalog kamar. |
| `409` | `IDENTITY_NUMBER_IN_USE` | Tampilkan pesan persis BR-11 (*"Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin."*). |
| `409` | `DUPLICATE_ENTRY` | Tampilkan pesan server (mis. email sudah terdaftar, nomor kamar/tipe duplikat, atau transaksi pending ganda). |
| `429` | `RATE_LIMIT_EXCEEDED` | Tampilkan toast peringatan (*"Terlalu banyak permintaan. Coba lagi beberapa saat."*) dan jeda tombol submit. |
| `500` / Network | `INTERNAL_ERROR` / Offline | Tampilkan pesan ramah dengan tombol **"Coba Lagi"**; dilarang mengubah state menjadi sukses palsu (`NFR-06`). |

### 6.2 Sumber Tunggal Batas Validasi Form

Selaras dengan konvensi SDD Backend Bagian 3.2, batas panjang dan format *field* pada skema Zod Frontend (`src/features/<modul>/<modul>.schema.js`) mengacu langsung pada **SRS** sebagai satu-satunya sumber kebenaran:

- Autentikasi & ganti password: `SRS-1.1` dan `SRS-1.2`.
- Data & dokumen identitas: `SRS-3.1`.
- Pembayaran simulasi & bukti bayar: `SRS-4.2`, `SRS-6.1`, `SRS-8.2`.
- Pengajuan refund: `SRS-7.1`.
- Pengaduan: `SRS Modul 9`.

### 6.3 Kesiapan Ekstensi Tahap 3 (Di Luar MVP — PRD Bagian 15)

Meskipun tidak dibangun pada MVP, arsitektur Frontend disiapkan agar penambahan fitur Tahap 3 tidak memerlukan perombakan struktur:

1. **Pembayaran QRIS Real-Time (`PRD 15.1`):** Modul `features/payments/` membaca flag `isSimulation` pada setiap transaksi/bukti sehingga tampilan `SimulationBanner` otomatis hanya muncul untuk transaksi simulasi, sedangkan transaksi QRIS kelak dapat menambahkan komponen `QrisPaymentPanel` (menampilkan kode QR, timer hitung mundur server WIB, dan polling/SSE status real-time) tanpa memengaruhi riwayat transaksi simulasi lama.
2. **Booking Kamar di Muka (`PRD 15.2`):** Halaman `RoomDetailPage` dan `features/rooms/` dirancang berbasis kartu status modular sehingga penambahan kalender ketersediaan dan alur booking di masa depan cukup menambahkan sub-fitur baru.
3. **Chatbot Informasi Resmi Kos (`PRD 15.3`):** Dapat dipasang sebagai *floating widget* independen pada `PublicLayout` dan `PortalLayout` yang terhubung ke modul baru `features/chatbot/` tanpa menyentuh alur transaksi maupun data pribadi (`CB-02`, `CB-05`).

---

## 7. Konfigurasi Lingkungan, Pengujian, & Rencana Pengerjaan

### 7.1 Variabel Lingkungan & Menjalankan Lokal

Template tersedia di [`frontend/.env.example`](file:///y:/Kuma/School/UAD/Semester%205/Matkul/PWD/Project/E-Kos/frontend/.env.example):

```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
VITE_PUBLIC_STORAGE_URL=http://localhost:4000/storage/public
VITE_APP_NAME=E-Kos
```

**Syarat Integrasi Lokal dengan Backend:**
- Pastikan `backend/.env` menyetel `FRONTEND_URL=http://localhost:5173` dan `PORT=4000`.
- Jalankan inisialisasi dependensi Frontend:
  ```bash
  cd frontend
  npm install
  copy .env.example .env
  npm run dev
  ```

### 7.2 Skenario Pengujian Kritis Frontend (`src/tests/`)

Sebelum rilis setiap milestone, Frontend wajib lulus skenario pengujian berikut:

1. **Unit Test Utilitas Inti:**
   - `currency.util.js`: verifikasi format Rupiah tanpa desimal dan pembulatan *round half-up* (`Math.floor(raw + 0.5)`) cocok dengan `backend/src/utils/pricing.util.js`.
   - `date.util.js`: verifikasi format WIB dan perhitungan selisih jam/hari tidak bergantung pada zona waktu OS.
   - `validation.util.js`: tolak berkas $> 5\text{ MB}$ dan tipe MIME selain JPG/PNG/PDF.
2. **Route Guard & Auth Flow Test:**
   - Pengguna dengan `mustChangePassword === true` tidak dapat membuka `/portal` atau `/admin` dan selalu diarahkan ke `/change-password`.
   - Respons `401` otomatis membersihkan state login dan mengarahkan ke `/login`.
   - Tombol "Sewa Kamar" hanya aktif untuk `USER` dengan `identityStatus === 'APPROVED'`, `!isActiveTenant`, dan kamar `AVAILABLE`.
3. **Alur Kritis Transaksi & Privasi:**
   - Checkout sewa awal tidak bisa disubmit tanpa centang peraturan kos dan berkas bukti bayar; `SimulationBanner` tampil; error `409 ROOM_UNAVAILABLE` & `IDENTITY_NUMBER_IN_USE` menampilkan umpan balik yang benar.
   - Daftar refund menampilkan nomor tujuan dalam format *masked* (`******1234`), sedangkan detail Admin menampilkan nomor lengkap.
   - Pratinjau berkas privat (`usePrivateFile`) mengirim kredensial cookie dan memanggil `URL.revokeObjectURL` saat komponen di-unmount.
4. **Responsivitas & Cetak:**
   - Verifikasi visual tanpa *horizontal overflow* pada lebar `360px` (seluler) dan `1280px` (desktop), serta tampilan cetak `ReceiptPage` menyembunyikan navigasi (`.no-print`).

### 7.3 Pemetaan Milestone & Pembagian Tugas Tim Frontend (Selaras `README.md`)

Mengacu pada pembagian tugas Kelompok Ngawiters di `README.md` Bagian 6 serta cakupan MVP Tahap 1 dan Tahap 2 pada SRS:

| Milestone | Anggota Frontend | Fokus Modul & Halaman |
| --- | --- | --- |
| **Milestone 1 (Fondasi & Tahap 1 — Sesuai `README.md`)** | **Nurrahmat Eko Nugroho** | Setup Vite & sistem CSS (`tokens.css`, `global.css`), komponen UI dasar, `PublicLayout`/`PortalLayout`/`AdminLayout`, routing & guards (`ProtectedRoute`, `RoleRoute`), `AuthContext` & `apiClient`, halaman `LoginPage`, `RegisterPage`, `ChangePasswordPage`, `AdminDashboardPage` (dasar), `AdminRoomsPage`, `AdminPricingPage`, `AdminHouseRulesPage`, dan `AdminAuditLogsPage`. |
| **Milestone 1 (Fondasi & Tahap 1 — Sesuai `README.md`)** | **Rafi Satya Prayoga** | `HomePage`, `RoomCatalogPage`, `RoomDetailPage` (dengan preview kalkulator harga), `HouseRulesPage`, `IdentityVerificationPage` (form + unggah ulang + riwayat), `AdminIdentitiesPage` (verifikasi + badge risiko BR-11 + `PrivateFileViewer`), dan `AdminUsersPage` (kelola akun, reset password 1x tampil, aktif/nonaktif). |
| **Milestone 2 (Operasional Penyewaan & Tahap 2 MVP)** | **Nurrahmat & Rafi (Kolaboratif)** | **Alur Transaksi & Sewa:** `CheckoutRoomPage`, `MyPaymentsPage` (+ batal mandiri), `ReceiptPage` (+ print/PDF), `AdminPaymentsPage`, `MyLeasePage`, `RenewalPage`, `AdminLeasesPage` (+ buat sewa manual). **Alur Operasional:** `MyRefundsPage`, `AdminRefundsPage`, `MyBillsPage`, `AdminBillsPage`, `MyComplaintsPage`, `AdminComplaintsPage`, `NotificationsPage`, pemutakhiran `AdminDashboardPage` lengkap (lama terkunci & badge *"Terlambat ditinjau"*), serta `AdminReportsPage` (+ ekspor CSV/PDF). |
