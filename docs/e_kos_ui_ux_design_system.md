# E-Kos — UI/UX Design System & Spesifikasi Tampilan Halaman

_Konsep Visual: **Warm Cozy Living** · Hangat, Bersih, Nyaman Seperti Pulang ke Rumah_

| Informasi | Keterangan |
| --- | --- |
| Nama Produk | E-Kos (_Cari Kos, Pesan Mudah, Tinggal Nyaman_) |
| Dokumen Acuan | E-Kos PRD, SRS, SDD Backend, & SDD Frontend |
| Arah Visual | **Warm Cozy Living** (Japandi / Modern Homestay — hangat, tenang, rapi, transparan) |
| Target Perangkat | Mobile ($\ge 360\text{ px}$), Tablet ($\ge 768\text{ px}$), Desktop ($\ge 1280\text{ px}$) |
| Cakupan | Design System + Blueprint Tampilan Seluruh **31 Halaman** (Publik, Auth, Portal Penghuni, Portal Admin) |

---

## 1. Identitas Visual & Filosofi "Cozy Kos"

Aplikasi kos yang nyaman tidak terasa seperti sistem perkantoran yang kaku atau dingin (abu-abu gelap dan biru korporat yang tajam). Sebaliknya, **E-Kos** dirancang agar pengunjung langsung merasakan atmosfer **kamar kos yang hangat, terang, bersih, dan terawat**:

- **Hangat & Mengundang:** Latar halaman memakai putih gading/krem hangat (*Warm Linen*) bukan putih murni yang menyilaukan, dipadukan dengan aksen kayu terakota (*Terracotta Wood*) dan hijau daun lembut (*Sage Leaf*).
- **Tenang & Lega:** Jarak antar kartu (*whitespace*) lapang, sudut membulat lembut (`12px`–`20px`), garis tepi hangat (*Sand Border*), serta bayangan halus bernuansa cokelat hangat (bukan hitam pekat).
- **Jujur & Jelas (`NFR-04`, `NFR-09`):** Informasi penting seperti ketersediaan kamar, rincian harga bulat Rupiah, batas waktu WIB, status verifikasi, dan banner **Simulasi Pembayaran (MVP)** selalu tampil menonjol namun tetap harmonis dengan warna tema.
- **Efisien untuk Admin:** Di Portal Admin, suasana hangat tetap dijaga agar mata tidak lelah saat mengelola operasional harian, namun elemen prioritas tinggi (kamar terkunci, badge **"Terlambat ditinjau"**, peringatan risiko BR-11) diberi kontras tegas agar langsung terlihat.

---

## 2. Design Tokens (Siap Diterapkan ke `frontend/src/styles/tokens.css`)

### 2.1 Palet Warna *Warm Cozy Living*

| Kategori | Nama Token | Kode Hex | Penggunaan Utama |
| --- | --- | --- | --- |
| **Brand Utama** | `--color-primary` | `#B85D3B` (*Terracotta Wood*) | Tombol aksi utama (*CTA*), tautan aktif, sorotan harga, indikator langkah aktif |
| | `--color-primary-hover` | `#9E4B2D` (*Deep Terracotta*) | Status *hover* tombol utama |
| | `--color-primary-soft` | `#F7E8E1` (*Blush Clay*) | Latar tombol sekunder hangat, menu sidebar aktif, sorotan lembut |
| **Brand Sekunder** | `--color-secondary` | `#4E6E58` (*Sage Leaf*) | Aksen tenang, ikon fasilitas, status *Tersedia*, suasana alami |
| | `--color-secondary-soft` | `#E6EFE8` (*Soft Sage*) | Latar badge *Tersedia* / *Aktif* / *Disetujui* |
| **Permukaan (Surface)** | `--color-bg` | `#FAF7F2` (*Warm Linen*) | Latar belakang utama seluruh halaman |
| | `--color-bg-subtle` | `#F2ECE3` (*Oat Sand*) | Latar sidebar, strip hero sekunder, tabel header, blok ringkasan |
| | `--color-surface` | `#FFFFFF` (*Soft Milk*) | Permukaan kartu, modal, form input, bukti transaksi |
| | `--color-border` | `#E6DDD1` (*Warm Sand*) | Garis tepi kartu, pembatas seksi, border input |
| **Teks (Ink)** | `--color-text` | `#2C221E` (*Espresso Ink*) | Judul dan teks isi utama (kontras tinggi $\ge 12:1$ di atas krem) |
| | `--color-text-muted` | `#6E6058` (*Warm Taupe*) | Subjudul, label form, metadata tanggal WIB, keterangan pendukung |
| **Semantik Status** | `--color-success` / `-bg` | `#2F6F4E` / `#E4F3EA` | `AVAILABLE`, `APPROVED`, `ACTIVE`, `PAID`, `COMPLETED`, `RESOLVED` |
| | `--color-warning` / `-bg` | `#A96214` / `#FDF1DC` | `LOCKED`, `PENDING_VERIFICATION`, `NEEDS_REVISION`, `PENDING_REVIEW`, `IN_PROGRESS`, `SimulationBanner` |
| | `--color-danger` / `-bg` | `#B53838` / `#FDE8E8` | `REJECTED`, `REJECTED_FINAL`, `OVERDUE`, `INACTIVE`, badge *"Terlambat ditinjau"*, peringatan BR-11 |
| | `--color-info` / `-bg` | `#2D6680` / `#E4F1F6` | `OCCUPIED`, `UNDER_REVIEW`, `SUBMITTED`, notifikasi informasi |
| | `--color-neutral` / `-bg` | `#5F554F` / `#EFEAE4` | `MAINTENANCE`, `ENDED`, `CANCELLED`, `NOT_UPLOADED` |

### 2.2 Tipografi, Sudut, & Elevasi

- **Heading Display (Nuansa Editorial Hangat):** `Georgia, 'Iowan Old Style', 'Palatino Linotype', serif` untuk judul hero & sapaan halaman agar terasa *homie* dan berkarakter.
- **UI & Body (Jelas & Modern):** `'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, sans-serif` untuk navigasi, formulir, tabel, nominal Rupiah (`font-variant-numeric: tabular-nums`), dan badge.
- **Skala Radius:** Input & tombol kecil `10px`, kartu standar `16px`, kartu hero & modal `22px`, badge & chip fasilitas `999px` (*pill*).
- **Bayangan Hangat:** `0 6px 24px -8px rgba(44, 34, 30, 0.08)` (*soft warm shadow*, tidak terasa keras).

---

## 3. Tata Letak Shell (*Layouts*) & Aturan Anti-Tumpuk Mobile

| Layout | Struktur Desktop ($\ge 1024\text{ px}$) | Adaptasi Seluler ($360\text{ px}$–$767\text{ px}$) |
| --- | --- | --- |
| **`PublicLayout`** | Navbar *sticky* transparan-krem (`72px`) dengan logo rumah hangat E-Kos, 3 tautan utama (*Beranda, Katalog Kamar, Peraturan*), tombol *Masuk / Daftar* (atau pill menuju *Portal*), serta Footer hangat berisi alamat, jam kunjung, dan kontak kos. | **Wajib 1 baris saja (`56px`)**: Logo E-Kos di kiri + 1 tombol ikon menu **☰** di kanan. Tautan navigasi serta tombol *Masuk / Portal* dimasukkan ke dalam *slide-down menu drawer* agar bagian atas layar tetap lega. |
| **`PortalLayout`** | Sidebar kiri warna *Oat Sand* (`260px`) berisi profil singkat + pill peran (*Calon Penyewa* / *Penyewa Aktif*), status identitas ringkas, dan menu portal; Topbar dengan sapaan hangat, ikon lonceng notifikasi + badge *unread*, dan tombol *Keluar*. | **Header 1 baris ringkas** (tombol **☰** + judul peran + ikon lonceng notifikasi) dipadukan dengan **Bottom Navigation Bar** berisi 3–4 menu utama di bagian bawah layar. |
| **`AdminLayout`** | Sidebar kiri (`272px`) terkelompok menjadi 3 seksi (*Antrean Operasional* dengan badge jumlah pending, *Kelola Properti Kos*, *Pengguna & Audit*). Area konten maksimal `1280px` agar tabel dan kartu lega. | **Header 1 baris** (identitas Admin + pill ringkas jumlah antrean) + **Bottom Navigation Bar** + drawer menu lengkap. Filter status & sub-menu memakai `<select>` dropdown 1 baris, dan daftar–detail menggunakan pola *Master-Detail* dengan tombol *Kembali* (bukan menumpuk banyak chip/tombol di atas konten). |

**Aturan Ketat Mobile (Anti-Clutter Header):**
1. Tidak boleh ada baris tombol/chip filter yang *wrap* lebih dari 1 baris di bagian atas layar seluler (`< 768px`). Gunakan `<select>` dropdown atau *segmented control* maksimal 2–3 kolom.
2. Pada Katalog Kamar mobile, daftar kamar dan detail kamar dipisah menggunakan pola *Master-Detail* (klik kartu $\rightarrow$ buka detail dengan tombol *← Kembali*).
3. Tombol aksi ganda di dalam kartu disusun rapi dalam `grid-cols-2` atau tombol *full-width* bertingkat sesuai hierarki primer/sekunder.

---

## 4. Desain Tampilan Setiap Halaman

### A. Halaman Publik (`src/pages/public/`)

| Halaman & Rute | Susunan Bagian & Elemen Visual Cozy |
| --- | --- |
| **1. `HomePage`** (`/`) | 1) **Hero Hangat 2-Kolom:** Judul serif *"Temukan Kamar Kos yang Bikin Betah Pulang"*, subjudul lokasi & konsep satu kos terkelola rapi, 2 CTA (*Lihat Kamar Tersedia* + *Baca Peraturan Kos*), dan kolase foto interior kamar bernuansa kayu + kartu mengambang *"4 Kamar Tersedia Sekarang"*.<br>2) **Strip Keunggulan Kos (4 Kartu):** Lokasi strategis, transaksi & bukti transparan, fasilitas lengkap, layanan pengaduan responsif.<br>3) **Pratinjau Kamar Pilihan (3 Kartu):** Foto rasio `4:3`, badge status (*Tersedia*), fasilitas chip, harga per bulan, dan info diskon 6/12 bulan.<br>4) **Alur Sewa 4 Langkah:** *Daftar $\rightarrow$ Verifikasi Identitas $\rightarrow$ Pilih Kamar & Bayar Simulasi $\rightarrow$ Langsung Huni*.<br>5) **Kartu Profil Kos & Kontak:** Deskripsi kos, alamat, jam operasional, dan tombol lihat peraturan. |
| **2. `RoomCatalogPage`** (`/rooms`) | 1) **Header Katalog Hangat:** Judul + ringkasan jumlah kamar `Tersedia`.<br>2) **Filter Bar Pill (Sticky):** Pencarian nomor/tipe kamar, filter Tipe Kamar, filter Status (`Semua`, `Tersedia`, `Terkunci`, `Terisi`, `Dalam Perawatan`), dan urutkan harga.<br>3) **Grid Kartu Kamar (3 kolom desktop / 2 tablet / 1 mobile):** Foto utama sudut membulat + indikator jumlah foto, badge status di pojok atas, nama tipe & nomor kamar, 3–4 chip fasilitas, harga bulanan tebal, label *"Hemat s.d. X% untuk 12 bln"*, dan tombol *Lihat Detail*. |
| **3. `RoomDetailPage`** (`/rooms/:id`) | Layout **2-Kolom** (kiri `60%`, kanan `40%` *sticky booking card*):<br>- **Kiri:** Galeri foto utama + thumbnail strip, badge status kamar, deskripsi suasana kamar, grid ikon fasilitas lengkap, dan cuplikan peraturan utama kos.<br>- **Kanan (Kartu Estimasi Sewa *Sticky*):** Harga bulanan besar, **Pemilih Durasi 3-Pill (`1 Bulan`, `6 Bulan`, `12 Bulan`)** yang langsung menampilkan rincian harga bulanan $\times$ bulan, potongan diskon %, dan **Total Sewa Bulat (IDR)**, serta tombol dinamis **"Sewa Kamar Ini"** (mengikuti aturan akses `SRS-2.1`: arahkan login / lengkapi identitas / nonaktif jika kamar tak tersedia atau user sudah punya sewa aktif). |
| **4. `HouseRulesPage`** (`/house-rules`) | Halaman baca bernuansa dokumen rapi (*paper card* di atas latar krem): header judul peraturan + badge **Versi Aktif (`v1`, `v2`, ...)** & tanggal terbit WIB, daftar pasal bernomor dengan tipografi nyaman dibaca, serta catatan bahwa persetujuan peraturan dicatat otomatis saat penyewaan/perpanjangan (`BR-15`). |

---

### B. Halaman Autentikasi (`src/pages/auth/`)

| Halaman & Rute | Susunan Bagian & Elemen Visual Cozy |
| --- | --- |
| **5. `LoginPage`** (`/login`) | **Split Card Hangat** (desktop 2 kolom; mobile 1 kolom bersih): sisi kiri panel ilustrasi/foto suasana kos hangat dengan kutipan tagline *"Cari Kos, Pesan Mudah, Tinggal Nyaman"*; sisi kanan form kartu putih berisi Email, Kata Sandi (dengan tombol intip/sembunyi), tombol utama *Masuk*, alert error ramah (termasuk kondisi akun `Nonaktif`), dan catatan *"Lupa kata sandi? Hubungi Admin untuk reset kata sandi sementara"*. |
| **6. `RegisterPage`** (`/register`) | Split card seragam dengan `LoginPage`: form Nama Lengkap, Email, Kata Sandi (min. 8 karakter dengan indikator kekuatan), Konfirmasi Kata Sandi, tanpa langkah verifikasi email, dan catatan singkat langkah berikutnya (verifikasi identitas di portal). |
| **7. `ChangePasswordPage`** (`/change-password`) | **Focused Centered Card** tanpa sidebar/menu navigasi (karena akses diblokir selama `mustChangePassword = true`): banner amber hangat menjelaskan alasan ganti password wajib, form `Kata Sandi Baru` & `Konfirmasi Kata Sandi`, tombol *Simpan & Lanjutkan*, dan tautan sekunder *Keluar*. |

---

### C. Halaman Portal Pengguna — Calon Penyewa, Mantan Penyewa, & Penyewa Aktif

| Halaman & Rute | Susunan Bagian & Elemen Visual Cozy |
| --- | --- |
| **8. `PortalDashboardPage`** (`/portal`) | **Sapaan Personal Hangat** (*"Selamat datang kembali, [Nama]"* + tanggal hari ini WIB).<br>- **Untuk Calon Penyewa:** *Progress Stepper* 3 tahap (*1. Lengkapi Identitas $\rightarrow$ 2. Pilih Kamar $\rightarrow$ 3. Verifikasi Pembayaran*), kartu status identitas saat ini (dengan tombol cepat unggah ulang bila `Perlu Perbaikan`), status pembayaran yang sedang menunggu, serta CTA *"Jelajahi Kamar Tersedia"*.<br>- **Untuk Penyewa Aktif:** Kartu Ringkasan Kamar Huni (foto kecil kamar, nomor kamar, sisa hari masa sewa, tombol cepat *Perpanjang*), kartu ringkas tagihan belum lunas, pengaduan aktif, dan 3 notifikasi terbaru.<br>- **Untuk Mantan Penyewa:** Banner informasi tenang bahwa sewa telah berakhir, akses cepat ke tagihan belum lunas (jika ada) serta riwayat transaksi/bukti (*read-only*). |
| **9. `IdentityVerificationPage`** (`/portal/identity`) | Layout 2-kolom (Status & Formulir + Riwayat Unggahan):<br>- **Banner Status Identitas:** Menampilkan badge status, catatan penenang khusus Penyewa Aktif bila diminta pembaruan (`BR-08`), atau kotak instruksi perbaikan (`reason` + `fixInstruction`) berwarna amber lembut bila `NEEDS_REVISION`, atau kotak terminal bila `REJECTED_FINAL`.<br>- **Formulir Data & Unggah Dokumen:** Input Nama Lengkap, Nomor HP, Nomor Identitas (NIK/KTP), serta area *drag-and-drop* `FileUpload` (JPG/PNG/PDF maks. 5 MB) dengan panduan foto KTP jelas.<br>- **Panel Riwayat Unggahan:** Timeline versi unggahan (`v1`, `v2`, ...) beserta pratinjau dokumen via `PrivateFileViewer`. |
| **10. `CheckoutRoomPage`** (`/portal/checkout/:roomId`) | **Banner `SimulationBanner` penuh di bagian atas (`NFR-09`)**, diikuti layout 2-kolom:<br>- **Kiri (Langkah Penyewaan):** 1) Pilih durasi sewa (`1`, `6`, `12` bulan); 2) Kotak gulir **Peraturan Kos Versi Aktif** + checkbox wajib persetujuan (`BR-15`); 3) Pilih metode simulasi (2 kartu radio besar: *Transfer Bank Simulasi* / *Dompet Digital Simulasi*) + nomor rekening/instruksi simulasi + `FileUpload` bukti bayar.<br>- **Kanan (Ringkasan Biaya *Sticky*):** Foto mini kamar, rincian harga bulanan $\times$ durasi, diskon %, **Total Bayar (IDR, terkunci)**, catatan penguncian kamar otomatis saat dikirim, tombol *"Kirim Pembayaran Simulasi"*. Alert khusus tampil jelas bila terjadi `409 ROOM_UNAVAILABLE` atau `IDENTITY_NUMBER_IN_USE`. |
| **11. `MyLeasePage`** (`/portal/lease`) | **Hero Card Sewa Aktif:** Foto kamar, nomor & tipe kamar, badge `Aktif` (+ badge `Dibuat Manual` bila `isManual`), bilah progres masa sewa (*Mulai* $\rightarrow$ *Berakhir pukul 23:59 WIB*), sisa hari, dan tombol **"Perpanjang Sewa"** (atau tooltip alasan blokir jika ada perpanjangan pending / refund aktif). Di bawahnya: **Timeline Riwayat Perpanjangan** & daftar **Riwayat Sewa Terdahulu** (`Berakhir`/`Dibatalkan`). |
| **12. `RenewalPage`** (`/portal/lease/renew`) | Serupa dengan `CheckoutRoomPage` namun tanpa pilihan kamar: `SimulationBanner`, kartu perbandingan **Tanggal Akhir Lama $\rightarrow$ Estimasi Tanggal Akhir Baru** (berbasis `anchorDate + accumulatedMonths`), pilihan durasi `1/6/12` bulan memakai harga terkini, checkbox wajib Peraturan Kos versi aktif, metode simulasi, dan unggah bukti bayar. |
| **13. `MyPaymentsPage`** (`/portal/payments`) | Filter tab (*Semua*, *Sewa Awal*, *Perpanjangan*, *Tagihan Layanan*). Setiap transaksi tampil sebagai **Kartu Transaksi** (desktop: tabel rapi) berisi kode transaksi, jenis, nominal bulat, waktu WIB, badge status + label simulasi, alasan penolakan (jika `Ditolak`), tombol **"Lihat Bukti"**, tombol pratinjau berkas bayar, dan tombol **"Batalkan Pembayaran"** (khusus `PENDING_VERIFICATION`, membuka `ConfirmDialog` penjelas efek pembatalan). |
| **14. `ReceiptPage`** (`/portal/payments/:id/receipt`) | **Kartu Kwitansi Resmi Bergaya Kertas Bersih** di tengah halaman dengan watermark lembut **"TRANSAKSI SIMULASI (MVP)"**: header logo E-Kos + Nomor Bukti + badge status, rincian Kode Transaksi, Nama Penyewa, Waktu Pencatatan (WIB), Jenis Transaksi, Keterangan Kamar/Periode, Metode Simulasi, dan kotak Nominal Total Rupiah besar. Tombol `.no-print`: **"Cetak / Simpan PDF"** (`window.print()`) dan *Kembali*. |
| **15. `MyRefundsPage`** (`/portal/refunds`) | `SimulationBanner` di atas. Terdiri dari 2 seksi:<br>1) **Transaksi Memenuhi Syarat Refund** (khusus Penyewa Aktif): menampilkan transaksi sewa yang masih dalam jendela **24 jam** dengan *countdown* sisa waktu dan tombol **"Ajukan Refund"** (atau **"Ajukan Ulang 1x"** pada refund ditolak dalam 24 jam). Modal form berisi Alasan, Jenis Tujuan (`Bank`/`E-Wallet`), Nomor Tujuan, dan Nama Pemilik Rekening.<br>2) **Riwayat Pengajuan Refund:** Menampilkan percobaan ke-1/ke-2, nomor tujuan ter-*masking* (`******1234`), status badge, nominal, dan alasan keputusan admin (*read-only* bagi mantan penyewa). |
| **16. `MyBillsPage`** (`/portal/bills`) | Kartu ringkas total tagihan `Belum Dibayar` / `Terlambat`. Daftar kartu tagihan (nama layanan mis. Wi-Fi, periode, jatuh tempo WIB, nominal bulat, status, alasan pembatalan bila `Dibatalkan`). Untuk status `UNPAID`/`OVERDUE` (termasuk mantan penyewa): tombol **"Bayar Tagihan"** membuka modal simulasi (`SimulationBanner`, metode, unggah bukti, **tanpa** checkbox peraturan kos). |
| **17. `MyComplaintsPage`** (`/portal/complaints`) | Header dengan tombol **"Buat Pengaduan Baru"** (hanya tampil bagi Penyewa Aktif; tersembunyi untuk mantan penyewa). Daftar kartu pengaduan (*Diajukan*, *Diproses*, *Selesai*) yang saat diklik membuka panel detail berisi deskripsi, lampiran foto (`PrivateFileViewer`), dan **Timeline Tindak Lanjut Admin** (hanya catatan non-internal `isInternal = false`). Catatan sopan pada status `Selesai` bahwa pengaduan tidak dapat dibuka kembali dan silakan buat pengaduan baru bila diperlukan. |
| **18. `NotificationsPage`** (`/portal/notifications`) | Header + tombol **"Tandai Semua Dibaca"** dan filter (*Semua* / *Belum Dibaca*). Daftar notifikasi hangat dengan titik indikator *unread* berwarna terakota, ikon per kategori (pengingat sewa H-7/H-3, tagihan, identitas, pembayaran, refund, pengaduan), waktu relatif + timestamp WIB, dan klik untuk membuka halaman terkait. |

---

### D. Halaman Portal Admin (`src/pages/admin/`)

| Halaman & Rute | Susunan Bagian & Elemen Visual Cozy-Operational |
| --- | --- |
| **19. `AdminDashboardPage`** (`/admin`) | 1) **Baris KPI Kamar (4 Kartu Status):** `Tersedia` (hijau sage), `Terkunci` (amber — menampilkan daftar kamar terkunci + **lama durasi terkunci**), `Terisi` (biru tenang), `Dalam Perawatan` (netral), + kartu **Penyewa Aktif**.<br>2) **Antrean Prioritas Hari Ini (Grid 2-Kolom):** Antrean Identitas, Antrean Pembayaran, dan Antrean Refund — masing-masing menyorot jumlah yang memiliki badge merah **"Terlambat ditinjau"** ($> 24\text{ j}$ / $> 48\text{ j}$), dilengkapi tautan langsung *"Tinjau Sekarang"*.<br>3) **Panel Perhatian Operasional:** Daftar **kamar dari sewa `Berakhir` yang masih berstatus `Terisi`** (dengan tombol cepat *"Perbarui Status Kamar"*), daftar sewa mendekati berakhir, ringkasan tagihan belum dibayar/terlambat, dan pengaduan belum selesai.<br>4) **Ringkasan Transaksi Periode Ini** (membedakan sewa aplikasi vs sewa manual). |
| **20. `AdminRoomsPage`** (`/admin/rooms`) | Layout 2 tab: **Daftar Kamar** & **Tipe Kamar**.<br>- *Daftar Kamar:* Filter status & tipe, tombol *Tambah Kamar*, kartu/tabel kamar dengan thumbnail foto, status badge, tombol edit, dan pemilih status (`Tersedia`/`Dalam Perawatan`; otomatis dikunci jika `Terkunci` atau ada sewa `Aktif`).<br>- *Tipe Kamar:* Kartu tipe kamar lengkap dengan daftar chip fasilitas, deskripsi, jumlah kamar, dan tombol *Tambah/Ubah Tipe*. |
| **21. `AdminPricingPage`** (`/admin/pricing`) | 2 panel bersih: **Harga Bulanan per Tipe Kamar** (input nominal bulat Rupiah dengan pratinjau format `Rp`) dan **Pengaturan Diskon Jangka Panjang** (kartu `6 Bulan` & `12 Bulan` dalam `%`), ditambah tabel **Simulasi Otomatis** harga 1/6/12 bulan (*round half-up*) agar admin langsung memverifikasi hasil akhir sebelum menyimpan, serta catatan *"Perubahan hanya berlaku untuk transaksi baru"*. |
| **22. `AdminHouseRulesPage`** (`/admin/house-rules`) | Split view: sisi kiri **Editor Peraturan Baru** (textarea rapi dengan tombol *"Terbitkan Versi v(N+1)"* + konfirmasi bahwa versi lama tetap tersimpan untuk jejak persetujuan); sisi kanan **Pratinjau Peraturan Versi Aktif** saat ini & metadata waktu terbit WIB. |
| **23. `AdminIdentitiesPage`** (`/admin/identities`) | Filter tab status (`Menunggu Verifikasi`, `Perlu Perbaikan`, `Disetujui`, `Ditolak Final`). Tabel menampilkan nama, NIK, waktu kirim, `OverdueReviewBadge` ($> 24\text{ j}$), serta **Badge Risiko BR-11** (merah bila `isIdNumberInActiveLease`, amber bila `isIdNumberFromRiskyAccount`). **Modal Tinjau** 2-kolom: kiri `PrivateFileViewer` (zoom KTP), kanan biodata + form keputusan (`Setujui` / `Minta Perbaikan` [wajib alasan & instruksi] / `Tolak Final` [wajib alasan + konfirmasi]). Pada tab `Disetujui`, tersedia tombol *"Minta Pembaruan"*. |
| **24. `AdminPaymentsPage`** (`/admin/payments`) | Filter jenis (`Sewa Awal`, `Perpanjangan`, `Tagihan`) & status. Tabel antrean menampilkan kode transaksi, pengguna, kamar/tagihan, nominal bulat, lama menunggu, dan `OverdueReviewBadge` ($> 24\text{ j}$). **Modal Verifikasi** 2-kolom: kiri pratinjau bukti bayar privat (`PrivateFileViewer`), kanan rincian transaksi + tombol **"Setujui Pembayaran"** dan **"Tolak Pembayaran"** (dropdown wajib 3 alasan sah: *Bukti tidak terbaca*, *Nominal tidak sesuai*, *Bukti tidak valid*). |
| **25. `AdminLeasesPage`** (`/admin/leases`) | Header dengan tombol menonjol **"+ Buat Sewa Manual"** (`FR-21`). Tabel seluruh sewa dengan filter status & penanda badge **"Dibuat Manual"**, rentang tanggal (`startDate` – `endDate` WIB), bulan akumulasi, dan detail kamar. **Modal Sewa Manual:** pemilih akun beridentitas `Disetujui`, pemilih kamar `Tersedia`, pemilih `Tanggal Mulai` ($\le$ hari ini) & `Tanggal Akhir` ($\ge$ hari ini), serta catatan bahwa sewa langsung aktif tanpa transaksi pembayaran. |
| **26. `AdminRefundsPage`** (`/admin/refunds`) | Filter status refund (`Menunggu Tinjauan`, `Sedang Ditinjau`, `Disetujui`, `Ditolak`, `Selesai`). Tabel daftar menampilkan nomor tujuan **ter-masking** (`******1234`), percobaan ke-1/2, dan `OverdueReviewBadge` ($> 48\text{ j}$). **Modal Pemrosesan Detail** (`GET /admin/refunds/:id`): menampilkan `SimulationBanner`, nomor tujuan **penuh** (khusus admin terautentikasi), rincian transaksi asal, serta tombol aksi sesuai transisi (*Mulai Tinjau*, *Setujui Refund* dengan peringatan dampak pada sewa/kamar, *Tolak* khusus alasan data tujuan tidak valid, dan *Tandai Selesai*). |
| **27. `AdminBillsPage`** (`/admin/bills`) | 2 tab: **Tagihan Penyewa** (tombol *Buat Tagihan*, filter status `Belum Dibayar`/`Terlambat`/`Menunggu Verifikasi`/`Lunas`/`Dibatalkan`, tombol *Batalkan Tagihan* [aktif hanya di `UNPAID`/`OVERDUE`, wajib isi `cancelReason`]) dan **Master Layanan Tambahan** (kelola nama layanan seperti Wi-Fi, tarif default IDR, siklus penagihan, sifat wajib/opsional, dan status aktif). |
| **28. `AdminComplaintsPage`** (`/admin/complaints`) | Filter status (`Diajukan`, `Diproses`, `Selesai`). **Drawer / Modal Detail Pengaduan:** isi aduan + foto lampiran (`PrivateFileViewer`), pemilih perubahan status satu arah (*Diajukan $\rightarrow$ Diproses $\rightarrow$ Selesai*, terkunci saat `Selesai`), serta kotak tambah catatan tindak lanjut dengan **Toggle "Catatan Internal (hanya terlihat Admin)"** dan daftar catatan lengkap berlabel *Internal* vs *Terlihat Penyewa*. |
| **29. `AdminUsersPage`** (`/admin/users`) | Pencarian nama/email + filter status (`Aktif`/`Nonaktif`) & peran. Tabel pengguna menampilkan nama, email, status peran (*Admin* / *Penyewa Aktif* / *Calon Penyewa*), status identitas, status akun, serta 2 aksi: **Reset Password** (membuka modal menampilkan `temporaryPassword` **satu kali saja** + tombol salin + peringatan merah) dan **Nonaktifkan / Aktifkan Akun** (dengan konfirmasi & pesan jelas bila gagal 3 syarat `FR-01`). |
| **30. `AdminReportsPage`** (`/admin/reports`) | Baris filter lengkap sesuai `K-14`: `Jenis Laporan` (Transaksi, Pembayaran, Refund, Tagihan, Sewa, Pengaduan), `Tanggal Mulai`, `Tanggal Akhir`, `Tipe`, `Status`, plus 2 tombol ekspor kanan atas: **"Unduh CSV"** dan **"Unduh PDF"**. Di bawahnya: kartu ringkasan total & tabel pratinjau laporan (termasuk kolom penanda **`Dibuat Manual`** untuk sewa). |
| **31. `AdminAuditLogsPage`** (`/admin/audit-logs`) | Tabel *read-only* bersih dengan filter `Tipe Entitas`, `Aksi`, `Pelaku`, dan rentang tanggal. Menampilkan stempel waktu WIB (`tabular-nums`), pelaku (Admin/Pengguna atau badge `SYSTEM` untuk cron job 00:00 WIB), aksi, ID entitas, dan modal/accordion pratinjau `metadata` JSON yang aman. |

---

## 5. Daftar Cek Konsistensi Pengalaman Pengguna (UX Checklist)

1. **Kejelasan Simulasi (`NFR-09`):** `SimulationBanner` bernuansa amber lembut hadir konsisten di checkout, perpanjangan, bayar tagihan, detail pembayaran, bukti transaksi, dan refund.
2. **Keamanan & Privasi UI (`NFR-01`, `NFR-02`):** Berkas privat selalu dimuat melalui `PrivateFileViewer` dengan kredensial cookie; nomor rekening refund selalu di-*masking* (`******1234`) pada tampilan daftar/riwayat.
3. **Zero Dead-End & Ramah Kesalahan (`NFR-04`):** Setiap *empty state* (belum punya sewa, belum ada pengaduan, kamar kosong) memakai ilustrasi ikon hangat + kalimat panduan + tombol langkah berikutnya.
4. **Satu Pandangan untuk Prioritas Admin:** Badge **"Terlambat ditinjau"** ($> 24\text{ j}$ / $> 48\text{ j}$), **Durasi Kamar Terkunci**, dan **Peringatan Risiko BR-11** memakai warna kontras tinggi agar tidak luput di antara warna krem hangat.
