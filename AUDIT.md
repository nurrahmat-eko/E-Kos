# AUDIT.md — Tahap 0 Migrasi Frontend E-Kos ke Desain "Rak Kunci"

> **Status Dokumen:** Audit Tahap 0 (belum ada perubahan kode aplikasi)  
> **Branch Kerja:** `redesign/rak-kunci` (dibuat dari `main` @ `8419879`)  
> **Tanggal Audit:** 23 Desember 2026  
> **Acuan:** PRD, SRS, SDD Backend, SDD Frontend, `design-ref/*.dc.html`, `design-ref/e-kos-tokens.css`

---

## 1. Ringkasan Eksekutif & Hasil Verifikasi Awal

Frontend E-Kos **sudah terbangun penuh (31 halaman)** dengan stack yang sesuai (`React 19`, `Vite 6`, `React Router 7`, `Axios`, `TanStack Query 5`, `React Hook Form + Zod`, CSS custom properties). Sesi autentikasi sudah memakai **HttpOnly cookie** (`withCredentials: true` di `frontend/src/services/apiClient.js`, tanpa `localStorage`/`sessionStorage`), dan tidak ditemukan `console.log` di `frontend/src/`.

Namun, audit menemukan sejumlah **cacat kritis** (perhitungan total harga detail kamar `Rp 0`/`NaN`, bukti transaksi kosong detail kamar/layanan, dropdown status kamar Admin rusak untuk transisi `OCCUPIED → AVAILABLE`, dead-zone navigasi tablet `768px–1023px`, bocornya kode pratinjau developer & data palsu ke bundle produksi, tidak adanya pembersihan cache saat logout/`401`, dan `/change-password` terbuka di dalam navigasi publik), **kebocoran 32+ jargon spesifikasi internal** (`SRS-*`, `BR-*`, `NFR-*`, `K-*`, dll.), **cacat mobile 360px/390px & aksesibilitas**, serta **React Hook Form + Zod belum dipakai sama sekali**.

### Hasil Verifikasi Baseline (`main` @ `8419879`)

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| **Test Unit & Auth** | `npm test --prefix frontend` | **Lulus (2 file, 8/8 test):** `src/tests/utils.test.js` (4), `src/tests/authContext.test.jsx` (4) |
| **Production Build** | `npm run build --prefix frontend` | **Berhasil:** 1786 modul, `dist/index.html` (0.44 kB), `dist/assets/index-DlRcSXbh.css` (12.89 kB), `dist/assets/index-BD97hAfA.js` (570.87 kB / gzip 161.20 kB — ada peringatan chunk >500 kB) |
| **Dev Server** | `npm run dev --prefix frontend` | **Berjalan:** Vite v6.4.6 siap di `http://localhost:5173/` (`HTTP 200`, judul `"E-Kos — Cari Kos, Pesan Mudah, Tinggal Nyaman"`) |

> Catatan: Referensi `design-ref/` telah diekstrak ke folder lokal untuk acuan Tahap 1–5 dan tidak mengubah kode aplikasi.

---

## 2. Daftar Halaman & Status Berfungsinya (Seluruh 31 Halaman)

### 2.1 Halaman Publik (4 Halaman)

| Rute | File | Status | Ringkasan Temuan |
| --- | --- | --- | --- |
| `/` | `frontend/src/pages/public/HomePage.jsx` | Parsial | Hanya mengambil `limit: 20`; harga "mulai dari" memakai harga bulanan mentah (belum menghitung diskon 12 bulan); `frontend/public/images/` masih kosong (hanya `.gitkeep`); tampilan masih desktop-first lama (bukan `V5-Beranda`). |
| `/rooms` | `frontend/src/pages/public/RoomCatalogPage.jsx` | Parsial | Masih katalog kartu desktop + filter `<select>` sempit di 360px (`width: 170` fixed di `.row` non-wrap); belum pola "Rak Kunci" 3 kolom + ringkasan bawah (`V5-Kamar`); tanpa pagination (`limit: 50`). |
| `/rooms/:id` | `frontend/src/pages/public/RoomDetailPage.jsx` | **Cacat Berat** | Membaca `simItem.totalAmount` padahal backend (`backend/src/utils/pricing.util.js:39-44`) mengirim `simItem.total` → total tampil `Rp 0` & diskon `NaN` saat terhubung backend nyata; prioritas CTA menempatkan `!isAvailable` sebelum `ADMIN` sehingga Admin tidak bisa klik "Kelola kamar" pada kamar non-tersedia; teks non-tersedia tidak menyebut status kamar; bocor `(BR-11)` dan `"Pembayaran MVP bersifat simulasi"`. |
| `/house-rules` | `frontend/src/pages/public/HouseRulesPage.jsx` | Parsial | Mengambil teks dinamis dari `GET /public/house-rules/latest`, namun menautkan PDF statis `/documents/house-rules.pdf` yang mudah tidak sinkron saat versi diperbarui Admin; bocor `(BR-15)`; belum gaya `V5-Aturan`. |

### 2.2 Halaman Auth (3 Halaman)

| Rute | File | Status | Ringkasan Temuan |
| --- | --- | --- | --- |
| `/login` | `frontend/src/pages/auth/LoginPage.jsx` | **Cacat Berat** | Menampilkan panel developer `"Mode Pratinjau UI Lokal"` (`Calon`/`Penyewa`/`Admin`) pada mode dev yang tembus ke halaman publik; bocor `(SRS-1.2)`; belum memakai React Hook Form + Zod (tanpa error per field); belum gaya `V5-Masuk`. |
| `/register` | `frontend/src/pages/auth/RegisterPage.jsx` | Parsial | Sudah punya field Nama (2–100 karakter), Email, Password (min 8), namun validasi masih manual via `useState` + alert tunggal (tanpa error per field); belum gaya `V5-Masuk`. |
| `/change-password` | `frontend/src/pages/auth/ChangePasswordPage.jsx` | **Cacat Berat** | Dirender di dalam `PublicLayout` (`frontend/src/routes/index.jsx:65-67`) sehingga navigasi publik tetap terbuka saat `mustChangePassword === true` (melanggar SRS-1.2 / SDD 5.1); bocor `(SRS-1.2)`; banner wajib reset selalu muncul meski dibuka saat `mustChangePassword === false`. |

### 2.3 Portal Pengguna (11 Halaman)

| Rute | File | Status | Ringkasan Temuan |
| --- | --- | --- | --- |
| `/portal` | `frontend/src/pages/prospective-tenant/PortalDashboardPage.jsx` | Parsial | `billsQuery` dan `notifQuery` tanpa error state; formula progress bar sewa `100 - daysLeft * 2` (L64) keliru untuk sewa 6/12 bulan; `getDaysRemaining` memakai UTC midnight bukan `23:59:59 WIB`. |
| `/portal/identity` | `frontend/src/pages/prospective-tenant/IdentityVerificationPage.jsx` | Parsial | Bocor `(NFR-01)` & `(K-04)`; kurang catatan penenang bahwa sewa aktif tidak terganggu saat `NEEDS_REVISION` (BR-08); saat revisi, field nomor HP & NIK kosong karena backend belum mengirim `tenantProfile`; tanpa error per field. |
| `/portal/checkout/:roomId` | `frontend/src/pages/prospective-tenant/CheckoutRoomPage.jsx` | Parsial | `409 ROOM_UNAVAILABLE` tidak melakukan `invalidateQueries(['public', 'rooms'])`; sukses tidak memanggil `refreshSession()`; `roomQuery.isError` disamarkan sebagai `"Kamar tidak ditemukan."` tanpa tombol Coba lagi; `ruleQuery.isError` macet di teks memuat; bocor `(BR-15)`. |
| `/portal/lease` | `frontend/src/pages/tenant/MyLeasePage.jsx` | Parsial | Tombol "Perpanjang Sewa" tidak mengecek prasyarat (`today <= endDate`, pending renewal, refund aktif); bocor `(BR-02)` & `(BR-08)`. |
| `/portal/lease/renew` | `frontend/src/pages/tenant/RenewalPage.jsx` | Parsial | Tidak menampilkan teks peraturan kos sebelum checkbox; tidak menampilkan estimasi tanggal akhir baru; tanpa error state untuk 3 query; bocor `(K-10)` & `(BR-18)`. |
| `/portal/payments` | `frontend/src/pages/tenant/MyPaymentsPage.jsx` | Berfungsi | Alur filter, batal mandiri, pratinjau berkas, pagination berfungsi. Minor: bocor `(BR-12)` di subtitle & `ConfirmDialog`. |
| `/portal/payments/:id/receipt` & `/admin/payments/:id/receipt` | `frontend/src/pages/tenant/ReceiptPage.jsx` | **Cacat Berat** | Membaca `summary.roomNumber`, `summary.serviceName`, `summary.periodLabel` di level atas padahal backend (`payments.service.js:387-395, 548-558, 698-709`) menaruhnya di `summary.room.roomNumber`, `summary.service.name`, `summary.service.periodLabel` → baris Kamar & Durasi serta Layanan tidak pernah tampil. |
| `/portal/refunds` | `frontend/src/pages/tenant/MyRefundsPage.jsx` | Parsial | Tanpa filter/countdown jendela 24 jam; tanpa tombol khusus "Ajukan Ulang Refund (1x)" di kartu ditolak percobaan ke-1; tanpa tombol Coba lagi saat error; tanpa pagination; bocor `(SRS-7.1)` & `(BR-14)`. |
| `/portal/bills` | `frontend/src/pages/tenant/MyBillsPage.jsx` | Berfungsi | Alur bayar tagihan (tanpa checkbox peraturan) & batal mandiri berfungsi. Minor: tanpa pagination; ganti tagihan tidak mereset `proofFile`; bocor `(K-10)`. |
| `/portal/complaints` | `frontend/src/pages/tenant/MyComplaintsPage.jsx` | Berfungsi | Alur buat & pantau pengaduan berfungsi. Minor: tanpa pagination; bocor `(BR-17)`. |
| `/portal/notifications` | `frontend/src/pages/tenant/NotificationsPage.jsx` | Parsial | Klik notifikasi tidak menavigasi ke halaman terkait berdasarkan `type`/`referenceId`; kartu klik memakai `<div onClick>` (tidak aksesibel keyboard); tanpa pagination & error mutasi; bocor `(BR-20)`. |

### 2.4 Portal Admin (13 Halaman)

| Rute | File | Status | Ringkasan Temuan |
| --- | --- | --- | --- |
| `/admin` | `frontend/src/pages/admin/AdminDashboardPage.jsx` | Parsial | Kartu kamar terkunci hanya menampilkan `lockedRooms[0]` (L64–67); antrean identitas tanpa `OverdueReviewBadge` (data juga belum ada dari backend); ringkasan transaksi mengabaikan `byType` & pembedaan sewa manual. |
| `/admin/rooms` | `frontend/src/pages/admin/AdminRoomsPage.jsx` | **Cacat Berat** | Dropdown status (L408–425) memetakan `OCCUPIED` ke value `AVAILABLE` sehingga Admin **tidak bisa** mengubah kamar `OCCUPIED` (sewa berakhir) kembali ke `AVAILABLE` tanpa pindah ke `MAINTENANCE` dulu; tidak menonaktifkan dropdown saat kamar punya sewa `ACTIVE`; tanpa loading/error state & pagination; bocor `(SRS-2.2)`. |
| `/admin/pricing` | `frontend/src/pages/admin/AdminPricingPage.jsx` | Parsial | Memuat diskon lewat `listPublicRooms({ page: 1, limit: 1 })` (L23–26) → jika 0 kamar ada, diskon selalu tampil `0%`; tanpa loading/error state; bocor `(BR-03)` & `"AuditLog"`. |
| `/admin/house-rules` | `frontend/src/pages/admin/AdminHouseRulesPage.jsx` | **Cacat Berat** | `useEffect` (L17–21) bergantung pada `[ruleQuery.data, content]` dan mereset `content` saat dikosongkan (`!content`) → Admin tidak bisa menghapus teks untuk mengetik ulang; tanpa loading/error state; bocor `(SRS-2.2)`. |
| `/admin/identities` | `frontend/src/pages/admin/AdminIdentitiesPage.jsx` | Parsial | State `reason`/`fixInstruction` terbagi antar kartu (L16–17); batas overdue memakai `>= 24` jam bukan `> 24` jam (L114–116); tanpa pagination; bocor `BR-11`. |
| `/admin/payments` | `frontend/src/pages/admin/AdminPaymentsPage.jsx` | Parsial | Tanpa filter `type`; tidak meng-invalidate `['admin', 'bills']` saat keputusan (L41–47); tanpa `ConfirmDialog` penolakan; state `rejectReason` terbagi antar kartu; bocor `(SRS-4.4)`. |
| `/admin/leases` | `frontend/src/pages/admin/AdminLeasesPage.jsx` | Parsial | Tanpa error/empty state, filter status/`isManual`, & pagination; default `startDate` memakai UTC (`toISOString`) bukan WIB (L16); input tanggal tanpa batas `max`/`min`; bocor `(FR-21)` & `"AuditLog"`. |
| `/admin/refunds` | `frontend/src/pages/admin/AdminRefundsPage.jsx` | Parsial | Tanpa error state pada daftar & detail panel (`RefundDetailPanel` mengembalikan `null` saat error); tanpa `ConfirmDialog` peringatan pembatalan sewa saat "Setujui Refund"; tanpa pagination; bocor `(NFR-02)` & `"di-masking"`. |
| `/admin/bills` | `frontend/src/pages/admin/AdminBillsPage.jsx` | Parsial | Dropdown layanan (L165–177) menampilkan layanan nonaktif (`isActive: false`) yang memicu `400 VALIDATION_ERROR`; tidak prefill `defaultPrice`; tanpa loading/error/empty state, filter status, & pagination; bocor `(SRS-8.2)`. |
| `/admin/complaints` | `frontend/src/pages/admin/AdminComplaintsPage.jsx` | Parsial | Tanpa error state & pagination; bocor `(BR-17)` & `"reopen"`. |
| `/admin/users` | `frontend/src/pages/admin/AdminUsersPage.jsx` | Parsial | Tanpa error/empty state & filter `role`; pencarian tanpa debounce (L91–94); bocor `(SRS-1.2)`. |
| `/admin/reports` | `frontend/src/pages/admin/AdminReportsPage.jsx` | Parsial | Dropdown status menampilkan enum mentah (`PENDING_VERIFICATION`, dsb.) bukan label Bahasa Indonesia (L127–130); kolom pratinjau terlalu ringkas; bocor `K-14`. |
| `/admin/audit-logs` | `frontend/src/pages/admin/AdminAuditLogsPage.jsx` | Parsial | Filter `entityType` kurang `Discount` & `HouseRule` (L57–68); tanpa filter `actorId`; pencarian `action` tanpa debounce; bocor `append-only` & `(BR-21)`. |

---

## 3. Daftar Cacat (Tingkat Keparahan, Penyebab, & Lokasi)

### 3.1 Kritis

| ID | Kategori | Cacat & Penyebab | File & Baris |
| --- | --- | --- | --- |
| `BUG-01` | Logika/API | Total harga detail kamar tampil `Rp 0` & diskon `NaN` karena membaca `simItem.totalAmount`, sementara backend mengirim `simItem.total`. | `frontend/src/pages/public/RoomDetailPage.jsx:59-64` |
| `BUG-02` | Logika/API | Baris Kamar & Durasi serta Layanan tidak pernah tampil pada bukti transaksi karena membaca `summary.roomNumber`/`serviceName`/`periodLabel` di level atas, bukan `summary.room.roomNumber` & `summary.service.name`/`periodLabel`. | `frontend/src/pages/tenant/ReceiptPage.jsx:135-149` |
| `BUG-03` | Logika/UI | Admin tidak bisa mengubah kamar `OCCUPIED` (pasca-sewa berakhir) ke `AVAILABLE` karena `<select>` memetakan `OCCUPIED` ke value `AVAILABLE` sehingga `onChange` tidak terpicu. | `frontend/src/pages/admin/AdminRoomsPage.jsx:408-425` |
| `BUG-04` | Mobile/Layout | **Dead-zone tablet `768px–1023px`:** `.mobile-menu-btn` & `.mobile-drawer` disembunyikan di `>=768px`, sedangkan `.app-sidebar` baru tampil di `>=1024px`. Tombol menu, drawer, lonceng notifikasi Portal, dan sidebar semuanya hilang. | `frontend/src/styles/global.css:512-515, 624-644`, `PortalLayout.jsx:113`, `AdminLayout.jsx:116` |
| `BUG-05` | Kebocoran Dev | Data palsu `PREVIEW_PERSONAS` (`Siti Rahma`, `Raka Pratama`, `Pengelola Kos`, `lease-1`) dan `enterPreviewSession` ikut ter-bundle di `AuthContext.jsx`; panel `"Mode Pratinjau UI Lokal"` muncul di `/login` pada mode dev. | `frontend/src/context/AuthContext.jsx:17, 20-85, 248-254`, `frontend/src/pages/auth/LoginPage.jsx:10, 41-44, 112-141` |
| `BUG-06` | Auth/Keamanan | Cache TanStack Query (`queryClient.clear()`) tidak dibersihkan saat `401` maupun `logout`, berisiko menampilkan sekilas data akun sebelumnya saat berganti akun di tab yang sama (selama `staleTime` 30 detik). | `frontend/src/context/AuthContext.jsx:229-240`, `frontend/src/services/apiClient.js:35-44` |
| `BUG-07` | Auth/Routing | `/change-password` dirender di dalam `PublicLayout`, sehingga menu navigasi publik tetap tampil saat pengguna terkunci `mustChangePassword === true`. | `frontend/src/routes/index.jsx:65-67`, `frontend/src/pages/auth/ChangePasswordPage.jsx:46` |

### 3.2 Tinggi

| ID | Kategori | Cacat & Penyebab | File & Baris |
| --- | --- | --- | --- |
| `BUG-08` | Logika/UI | Textarea peraturan kos Admin langsung terisi ulang teks lama begitu dikosongkan (`useEffect` memiliki dependency `content` dan mengecek `!content`). | `frontend/src/pages/admin/AdminHouseRulesPage.jsx:17-21` |
| `BUG-09` | Kebocoran Dev | Lebih dari 32 kemunculan kode spesifikasi/istilah internal (`BR-*`, `SRS-*`, `NFR-*`, `FR-*`, `K-*`, `AuditLog`, `append-only`, `di-masking`, `reopen`) bocor ke teks UI di 20+ halaman. | Lihat daftar lengkap di Lampiran A di bawah |
| `BUG-10` | Layout/Desain | Layout publik lama bersifat desktop-first, membingungkan, dan belum mengikuti desain **"Rak Kunci"** (menu bawah 4 tujuan, lebar maks. 480px di >=768px, palet & font Young Serif + Outfit). | `PublicLayout.jsx`, `HomePage.jsx`, `RoomCatalogPage.jsx`, `RoomDetailPage.jsx`, `HouseRulesPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx` |
| `BUG-11` | Mobile/Layout | Overflow & komponen terhimpit di `360px`/`390px`: `.btn { white-space: nowrap }`; `.grid-4` (2 kolom di 360px) memotong `<input type="date">` & menyempitkan form; `.row` tanpa `flex-wrap` menekan input pencarian & badge; `.app-bottom-nav` tanpa `env(safe-area-inset-bottom)`. | `global.css:96-100, 126-130, 187-200, 548-561`, `RoomCatalogPage.jsx:50`, `AdminUsersPage.jsx:85,171`, `AdminDashboardPage.jsx:105,117`, `AdminIdentitiesPage.jsx:133`, `AdminPricingPage.jsx:92`, `AdminReportsPage.jsx:90`, `AdminAuditLogsPage.jsx:48`, `AdminBillsPage.jsx:264` |
| `BUG-12` | Aksesibilitas | Tidak ada `:focus-visible` di `global.css`; `.input/.select/.textarea` menyetel `outline: none`; tidak ada dukungan `prefers-reduced-motion`; target sentuh <44px (`.mobile-menu-btn` 38px, `.btn-sm` ~32px, `.segmented-btn` ~34px, checkbox 17px, tombol hapus foto ~12px); tanpa `aria-pressed` & `aria-expanded`; `<div onClick>` di notifikasi; `ConfirmDialog` tanpa `Escape`/focus trap; `FileUpload` tanpa `e.preventDefault()` saat Space. | `global.css:202-205, 256-267, 388-396, 481-482`, `NotificationsPage.jsx:75-81`, `ConfirmDialog.jsx:15-60`, `FileUpload.jsx:42-48`, `AdminRoomsPage.jsx:290-296, 353-359` |
| `BUG-13` | Logika/UX | Prioritas dan label tombol Sewa di detail kamar tidak sesuai aturan `V5D-Sewa` (`!isAvailable` memblokir `ADMIN`; tidak menyebutkan status kamar saat non-tersedia). | `frontend/src/pages/public/RoomDetailPage.jsx:72-128` |
| `BUG-14` | API/State | Pada `CheckoutRoomPage`, error `409 ROOM_UNAVAILABLE` tidak meng-invalidate `['public', 'rooms']`, dan sukses tidak memanggil `refreshSession()`. | `frontend/src/pages/prospective-tenant/CheckoutRoomPage.jsx:40-51` |
| `BUG-15` | UX/Validasi | `react-hook-form`, `zod`, dan `@hookform/resolvers` sudah terpasang tetapi **tidak dipakai satu halaman pun**. Error validasi `error.details` dari backend tidak dipetakan ke pesan error per field. | Seluruh form di `frontend/src/pages/` |
| `BUG-16` | Logika/API | Dropdown "Buat Tagihan Baru" memuat layanan nonaktif (`isActive: false`) yang langsung ditolak backend (`400 VALIDATION_ERROR`). | `frontend/src/pages/admin/AdminBillsPage.jsx:165-177` |

### 3.3 Sedang

| ID | Kategori | Cacat & Penyebab | File & Baris |
| --- | --- | --- | --- |
| `BUG-17` | Data/Aset | `HomePage` hanya mengambil `limit: 20` kamar & belum menghitung harga "mulai dari" pasca-diskon 12 bulan; `frontend/public/images/` kosong (hanya `.gitkeep`). | `frontend/src/pages/public/HomePage.jsx:18-26`, `frontend/public/images/` |
| `BUG-18` | Logika/API | `AdminPricingPage` membaca diskon dari `listPublicRooms({ limit: 1 })` → gagal menampilkan diskon tersimpan saat 0 kamar ada. | `frontend/src/pages/admin/AdminPricingPage.jsx:23-26, 44-50` |
| `BUG-19` | Zona Waktu | `getDaysRemaining` mem-parse `YYYY-MM-DD` sebagai UTC midnight (`07:00 WIB`), bukan `23:59:59 WIB`; `AdminLeasesPage` memakai `new Date().toISOString().slice(0, 10)` (UTC) alih-alih WIB. | `frontend/src/utils/date.util.js:30-36`, `frontend/src/pages/admin/AdminLeasesPage.jsx:16` |
| `BUG-20` | UX/Data | Progress bar sewa memakai rumus arbitrer `100 - daysLeft * 2`; dropdown status `AdminReportsPage` menampilkan enum mentah; tautan PDF statis `house-rules.pdf` rawan tidak sinkron dengan versi dinamis API. | `PortalDashboardPage.jsx:64`, `AdminReportsPage.jsx:127-130`, `HouseRulesPage.jsx:47-53` |
| `BUG-21` | UX/State | Error/loading/empty state, `Pagination`, atau `ConfirmDialog` belum lengkap di `RenewalPage`, `MyRefundsPage`, `AdminRoomsPage`, `AdminLeasesPage`, `AdminRefundsPage`, `AdminBillsPage`, `AdminComplaintsPage`, `AdminUsersPage`, `AdminPaymentsPage`. | Lihat Bagian 2.3 & 2.4 |
| `BUG-22` | API/State | `AdminPaymentsPage` tidak meng-invalidate `['admin', 'bills']` pasca-keputusan & belum menyediakan filter `type`. | `frontend/src/pages/admin/AdminPaymentsPage.jsx:41-47` |
| `BUG-23` | UX/Alur | `MyLeasePage` tidak mengecek prasyarat tombol perpanjangan; `RenewalPage` tidak menampilkan teks peraturan & estimasi tanggal akhir baru; `NotificationsPage` tidak menavigasi ke entitas terkait; `MyRefundsPage` belum punya filter/countdown 24 jam & tombol "Ajukan Ulang Refund (1x)". | `MyLeasePage.jsx:44-47`, `RenewalPage.jsx:51-57, 117-125`, `NotificationsPage.jsx`, `MyRefundsPage.jsx` |

### 3.4 Rendah

| ID | Kategori | Cacat & Penyebab | File & Baris |
| --- | --- | --- | --- |
| `BUG-24` | Tipografi | Font `Young Serif` dan `Outfit` belum dimuat di `frontend/index.html`. | `frontend/index.html` |
| `BUG-25` | Performa | Chunk JS tunggal `570.87 kB` (peringatan Vite >500 kB; belum ada lazy loading / code-splitting per rute). | `frontend/src/routes/index.jsx` |
| `BUG-26` | UX/Filter | Input pencarian tanpa debounce (`AdminUsersPage`, `AdminAuditLogsPage`); state form terbagi antar kartu (`AdminIdentitiesPage`, `AdminPaymentsPage`); filter `entityType` audit kurang `Discount` & `HouseRule`; belum ada filter `actorId`. | `AdminUsersPage.jsx`, `AdminAuditLogsPage.jsx`, `AdminIdentitiesPage.jsx`, `AdminPaymentsPage.jsx` |

### 3.5 Temuan Sisi Backend (Dicatat & Dilaporkan — Tidak Diubah)

Sesuai batasan tugas, **backend tidak diubah**. Empat keterbatasan berikut ditemukan dan perlu ditindaklanjuti terpisah oleh tim backend:

1. **`GET /api/v1/admin/dashboard` kurang field `identityQueue.overdueReview`:** `backend/src/modules/dashboard/dashboard.service.js:152-155` hanya mengembalikan `{ pendingVerification, needsRevision }` tanpa indikator terlambat ditinjau (>24 jam) sebagaimana diminta SRS Modul 10 / SDD 5.10.
2. **Belum ada endpoint `GET /api/v1/admin/discounts`:** memaksa `AdminPricingPage` mengambil diskon lewat `GET /public/rooms?page=1&limit=1`, yang tidak bisa menampilkan diskon tersimpan jika belum ada kamar.
3. **Belum ada endpoint `GET /api/v1/admin/rooms` / flag `hasActiveLease`:** UI admin hanya memakai `GET /public/rooms` sehingga tidak bisa membedakan kamar `OCCUPIED` dengan sewa `ACTIVE` vs sewa `ENDED` untuk menonaktifkan dropdown status dengan akurat.
4. **`GET /api/v1/identity/me` tidak mengembalikan `tenantProfile`:** `backend/src/modules/identities/identities.service.js:116-127` tidak menyertakan `fullName`, `phoneNumber`, dan `idNumber`, sehingga form revisi (`NEEDS_REVISION`) tidak bisa mengisi otomatis nomor HP & NIK sebelumnya.

### Lampiran A — Lokasi Kebocoran Jargon Spesifikasi di UI

- `ChangePasswordPage.jsx:46` (`SRS-1.2`), `LoginPage.jsx:109` (`SRS-1.2`)
- `HouseRulesPage.jsx:68` (`BR-15`), `RoomDetailPage.jsx:111` (`BR-11`) & `:275` (`MVP`)
- `IdentityVerificationPage.jsx:85` (`NFR-01`) & `:108` (`K-04`)
- `CheckoutRoomPage.jsx:82, 145` (`BR-15`)
- `MyLeasePage.jsx:39` (`BR-02`) & `:98` (`BR-08`)
- `RenewalPage.jsx:76` (`K-10`) & `:98` (`BR-18`)
- `MyPaymentsPage.jsx:63, 164` (`BR-12`)
- `MyRefundsPage.jsx:68` (`SRS-7.1`) & `:86` (`BR-14`)
- `MyBillsPage.jsx:79` (`K-10`)
- `MyComplaintsPage.jsx:52` (`BR-17`)
- `NotificationsPage.jsx:48` (`BR-20`)
- `AdminRoomsPage.jsx:222` (`SRS-2.2`), `AdminPricingPage.jsx:84` (`BR-03`, `AuditLog`), `AdminHouseRulesPage.jsx:46` (`SRS-2.2`)
- `AdminIdentitiesPage.jsx:77, 148` (`BR-11`), `AdminPaymentsPage.jsx:71` (`SRS-4.4`)
- `AdminLeasesPage.jsx:75` (`FR-21`) & `:138` (`AuditLog`), `AdminRefundsPage.jsx:144` (`NFR-02`, `di-masking`)
- `AdminBillsPage.jsx:141` (`SRS-8.2`), `AdminComplaintsPage.jsx:59` (`BR-17`, `reopen`)
- `AdminUsersPage.jsx:82` (`SRS-1.2`), `AdminReportsPage.jsx:70` (`K-14`), `AdminAuditLogsPage.jsx:44` (`append-only`, `BR-21`)

> Catatan: Label penanda **"Mode Simulasi Pembayaran (MVP)"** pada `SimulationBanner.jsx` dan **"TRANSAKSI SIMULASI (MVP)"** pada `ReceiptPage.jsx` **dipertahankan** karena diwajibkan oleh SRS-4.5 / NFR-09 / SDD 4.1–4.2.

---

## 4. Ketidaksesuaian dengan SRS / SDD & Pengecualian Desain "Rak Kunci"

### 4.1 Pengecualian Disengaja (Keputusan Desain "Rak Kunci")

| Aspek | Dokumen Lama (SDD Frontend) | Keputusan Desain Baru (Dipatuhi) |
| --- | --- | --- |
| Navigasi publik | Topbar + hamburger menu di mobile | **Menu bawah 4 tujuan** (`Beranda`, `Kamar`, `Aturan`, `Akun`) dengan `aria-current`; `Akun` menuju `/portal` atau `/admin` saat login. |
| Lebar layar publik | Container desktop 1200px | Acuan `390px` (minimal `360px`). Di `>=768px`, halaman publik terpusat dengan **lebar maks. `480px`**. |
| Peraturan kos | Satu halaman teks panjang | Tetap dari `GET /api/v1/public/house-rules/latest` (**satu teks berversi**, bukan 5 kategori mockup). Bila punya paragraf/judul jelas, pecah tiap bagian jadi satu catatan; bila tidak, tampilkan teks utuh dalam satu kartu. Tampilkan nomor versi. |
| Form daftar | Mockup `V5-Masuk` hanya Email & Password | `/login` & `/register` tetap terpisah; **Daftar wajib punya field Nama (2–100 karakter)** + Email + Password min 8 karakter. |
| Format harga Beranda | Mockup menyingkat `Rp1,08 jt` | Ditulis penuh, mis. `Rp1.080.000`, dihitung dari data API. |
| Foto Beranda | Ilustrasi SVG `RoomIllustration` | Tiga foto lengkung memakai aset di `public/images/` dengan fallback bidang warna `--color-photo` (`#A9C9BF`). |

### 4.2 Penyimpangan Nyata Kode Saat Ini terhadap SRS/SDD

| Area | Ketentuan SRS/SDD | Keadaan Kode Saat Ini |
| --- | --- | --- |
| Keamanan `mustChangePassword` | Hanya `/change-password` + Logout yang boleh diakses (SRS-1.2, SDD 5.1) | `/change-password` terpasang di dalam `PublicLayout` |
| Pembersihan sesi | `401` dan logout membersihkan cache sensitif (SDD 2.1) | `queryClient.clear()` belum dipanggil |
| Validasi formulir | React Hook Form + Zod + mapping `error.details` per field (SDD 2.1, 6.1, NFR-04) | Belum ada halaman yang memakainya |
| Detail kamar & bukti | Total harga & ringkasan kamar/layanan tampil akurat (BR-03, BR-13) | `simItem.totalAmount` & flat `summary.*` tidak cocok dengan API backend |
| Konkurensi checkout | `409 ROOM_UNAVAILABLE` meng-invalidate daftar kamar (SDD 6.1) | Tidak meng-invalidate `['public', 'rooms']` |
| Tablet `768px–1023px` | Navigasi Portal & Admin selalu tersedia (`<1024px` drawer, `>=1024px` sidebar) | Navigasi hilang total di rentang `768px–1023px` |
| Kebersihan UI | Tanpa data palsu & tanpa jargon kode internal di antarmuka pengguna | `PREVIEW_PERSONAS` ada di `AuthContext.jsx`; 32+ kode `BR-*`/`SRS-*` tampil di UI |

---

## 5. Inventaris Komponen, Hooks, & Gaya

### 5.1 Dipertahankan (dengan perbaikan minor bila perlu)
- **Services & API (13 file):** `services/apiClient.js` (+ callback clear cache), `services/fileService.js`, seluruh 11 adapter `features/*/*.api.js` (`audit`, `bills`, `complaints`, `dashboard`, `identities`, `leases`, `notifications`, `payments`, `refunds`, `rooms`, `users`).
- **Constants & Routes:** `constants/enums.js`, `constants/kosProfile.js`, `routes/routePaths.js`, `routes/ProtectedRoute.jsx`, `routes/RoleRoute.jsx`, `routes/GuestRoute.jsx`.
- **Utils & Hooks:** `utils/currency.util.js`, `utils/date.util.js` (perbaiki perhitungan WIB), `utils/error.util.js`, `utils/validation.util.js`, `hooks/useAuth.js`, `hooks/usePrivateFile.js`.
- **Komponen & Styles:** `components/feedback/PrivateFileViewer.jsx`, `components/feedback/OverdueReviewBadge.jsx`, `components/feedback/SimulationBanner.jsx` (pertahankan penanda simulasi wajib SRS), `components/ui/Pagination.jsx`, `styles/print.css`.

### 5.2 Dirombak
- `context/AuthContext.jsx` — hapus `PREVIEW_PERSONAS`, `isPreview`, dan `enterPreviewSession`; tambah pembersihan cache Query.
- `routes/index.jsx` — keluarkan `/change-password` dari `PublicLayout` ke layout auth bersih tanpa navigasi publik.
- `styles/tokens.css` — ganti ke token V5 **"Rak Kunci"** dari `design-ref/e-kos-tokens.css` ditambah token semantik pendukung Portal & Admin dengan kontras >=4.5:1.
- `styles/global.css` — rapikan reset, focus ring `3px` `--color-primary`, `prefers-reduced-motion`, `safe-area-inset-bottom`, target sentuh >=44px, perbaiki breakpoint tablet `768–1023px` & overflow `360px`.
- `components/layout/PublicLayout.jsx` — shell mobile-first maks `480px`, `BottomNav` 4 tujuan, footer info kos di akhir konten di atas menu.
- `components/layout/PortalLayout.jsx` & `AdminLayout.jsx` — token Rak Kunci, sidebar `>=1024px`, drawer `<1024px` (perbaiki dead-zone tablet); Admin lebih padat & tenang tanpa bentuk lengkung dekoratif atau catatan miring.
- `components/ui/StatusBadge.jsx` — selalu menampilkan teks status + gaya Rak Kunci.
- `components/ui/FileUpload.jsx` — perbaiki `e.preventDefault()` Space, truncation nama file, & gaya baru.
- `components/feedback/ConfirmDialog.jsx` — tambah `Escape` handler, atribut ARIA, & tombol >=44px.

### 5.3 Dihapus
- `components/ui/RoomIllustration.jsx` — diganti `ArchImage` dengan aset `public/images/` dan fallback warna `--color-photo`.
- Seluruh kode `PREVIEW_PERSONAS` / `isPreview` / `enterPreviewSession` di `AuthContext.jsx` dan panel pratinjau dev di `LoginPage.jsx`.
- Aturan CSS lama "Warm Cozy Living" yang tidak terpakai (dibersihkan pada Tahap 5).

### 5.4 Dibuat Baru (Tahap 1)
- **UI:** `Button.jsx` (utama/accent, terpilih/primary, sekunder/outline, nonaktif/muted, loading), `Input.jsx` (label aksesibel & error per field), `Card.jsx`, `ArchImage.jsx` (foto lengkung + fallback `--color-photo` & nomor/label kamar), `KeyTag.jsx` (gantungan kunci Rak Kunci dengan `aria-pressed` & teks status), `BottomSheet.jsx` (ringkasan kamar terpilih, transisi `200ms ease-out` menghormati `prefers-reduced-motion`).
- **Layout:** `BottomNav.jsx` (4 tujuan, `aria-current`, `safe-area-inset-bottom`, tidak menutupi konten).
- **Feedback:** `Skeleton.jsx`, `EmptyState.jsx`, `ErrorState.jsx` (dengan tombol `"Coba lagi"`).
- **Hook & Helper:** `hooks/useDebounce.js`, `utils/rentAction.util.js` (logika murni tombol sewa `V5D-Sewa` agar teruji unit test).

---

## 6. Rencana Migrasi Bertahap & Poin Konfirmasi

### Tahap 1 — Fondasi
1. **Perbaikan cacat berat logika, auth, & API** (`BUG-01`, `BUG-02`, `BUG-03`, `BUG-05`, `BUG-06`, `BUG-07`, `BUG-08`, `BUG-13`, `BUG-14`, `BUG-16`, `BUG-19`) + helper `rentAction.util.js` + **unit/integration test** (perhitungan harga, tombol sewa `V5D-Sewa`, guard `ProtectedRoute`/`RoleRoute`/`GuestRoute`, `AuthContext` tanpa preview).
2. **Token & Font:** pasang token `design-ref/e-kos-tokens.css` ke `src/styles/tokens.css`, muat `Young Serif` & `Outfit` di `frontend/index.html`, rapikan `src/styles/global.css` (a11y, focus ring, `prefers-reduced-motion`, `safe-area-inset-bottom`, breakpoint tablet).
3. **Komponen dasar:** bangun seluruh komponen baru di Bagian 5.4 + pembaruan `StatusBadge`, `FileUpload`, `ConfirmDialog`.

### Tahap 2 — Halaman Publik & Auth *(Berhenti untuk persetujuan)*
1. Rombak `PublicLayout` (4-tab `BottomNav`, maks. `480px`, footer info kos di atas menu).
2. Migrasikan `HomePage` (`V5-Beranda`), `RoomCatalogPage` (`V5-Kamar`, rak kunci 3 kolom + filter + `BottomSheet`), `RoomDetailPage` (`V5-Detail` + `V5D-Sewa`), `HouseRulesPage` (`V5-Aturan`, teks berversi dari API).
3. Migrasikan `LoginPage`, `RegisterPage` (`V5-Masuk` + React Hook Form & Zod + field Nama wajib di Register), dan `ChangePasswordPage` (gaya `V5-Masuk`, tanpa navigasi publik saat wajib ganti password).

### Tahap 3 — Portal Penyewa (`/portal/*`)
- Terapkan token & komponen Rak Kunci pada `PortalLayout` (sidebar `>=1024px`, drawer `<1024px`) dan seluruh 11 halaman portal.
- Perbaiki semua sisa cacat (`BUG-09`, `BUG-15`, `BUG-20`, `BUG-21`, `BUG-23`).

### Tahap 4 — Portal Admin (`/admin/*`)
- Terapkan token Rak Kunci dengan gaya lebih padat & tenang (tanpa bentuk lengkung dekoratif maupun catatan miring) pada `AdminLayout` dan seluruh 13 halaman admin; tabel bergulir di dalam wadahnya atau menjadi kartu di ponsel.
- Perbaiki semua sisa cacat (`BUG-09`, `BUG-11`, `BUG-15`, `BUG-18`, `BUG-20`, `BUG-21`, `BUG-22`, `BUG-26`).

### Tahap 5 — Bersih-bersih & Verifikasi
- Hapus CSS & komponen lama tidak terpakai (`RoomIllustration.jsx`, aturan lama).
- Verifikasi tanpa horizontal scroll di `360px`, `390px`, `768px`, dan `1280px`.
- Jalankan `npm test --prefix frontend` dan `npm run build --prefix frontend`.
- Ambil tangkapan layar halaman publik dan susun laporan akhir.

### Poin Konfirmasi Sebelum Memulai Tahap 1
1. **Foto Beranda (`frontend/public/images/`):** Saat ini folder tersebut masih kosong (hanya `.gitkeep`). Apakah kita lanjut memakai fallback bidang warna `--color-photo` (`#A9C9BF`) terlebih dahulu hingga foto asli kos disediakan?
2. **Tombol Sewa untuk `ADMIN` pada kamar non-tersedia:** Saat akun `ADMIN` membuka detail kamar berstatus `Terisi`/`Terkunci`/`Dalam Perawatan`, apakah tetap menampilkan tautan **"Kelola kamar"** (rekomendasi, agar admin langsung bisa mengelola) atau tombol dinonaktifkan?
