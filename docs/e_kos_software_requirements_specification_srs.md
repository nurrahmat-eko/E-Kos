# E-Kos — Software Requirements Specification (SRS)

*Versi Ramping & Siap Implementasi · Acuan Penyusunan SDD Frontend dan Backend*

| Informasi | Keterangan |
| --- | --- |
| Nama Produk | E-Kos (Sistem Informasi Penyewaan dan Pengelolaan Kos) |
| Dokumen Acuan | E-Kos — Product Requirements Document (PRD) versi Final MVP |
| Cakupan SRS | Ruang Lingkup MVP (Tahap 1 dan Tahap 2) |
| Target Pembaca | Backend Engineer, Frontend Engineer, QA Engineer, Product Manager |
| Zona Waktu & Mata Uang | Tunggal **WIB (UTC+7)** · **Rupiah (IDR)** bilangan bulat (*integer*) |

---

## 1. Gambaran Umum & Batasan Teknis

### 1.1 Arsitektur & Lingkungan Operasi

* **Jenis Sistem:** Aplikasi web *client-server* responsif (desktop dan seluler) untuk satu pemilik dan satu lokasi kos.
* **Kontrol Akses (RBAC):** Seluruh pemeriksaan autentikasi dan otorisasi wajib dijalankan di sisi server (*server-side*). Frontend menerapkan *route guard* untuk kenyamanan navigasi, namun bukan pengganti validasi backend.
* **Empat Konteks Aktor:**
  1. `Pengunjung`: belum login.
  2. `Calon Penyewa`: akun login tanpa sewa `Aktif` (termasuk mantan penyewa yang sewanya sudah `Berakhir`/`Dibatalkan`).
  3. `Penyewa`: akun login dengan sewa `Aktif`.
  4. `Admin`: akun pengelola (dibuat via *seed*, boleh lebih dari satu, seluruhnya berhak penuh).
* **Penyimpanan Berkas:** Foto kamar bersifat publik. Dokumen identitas dan berkas bukti pembayaran bersifat **privat** (tidak dapat diakses lewat URL publik langsung; diakses via *endpoint* terautentikasi atau *signed URL* berumur pendek).
* **Kesiapan Pengembangan Lanjutan (Tahap 3):** Entitas transaksi wajib menyediakan penanda `is_simulation = true` agar kompatibel saat integrasi QRIS real-time ditambahkan tanpa mengubah data MVP.

### 1.2 Konvensi Perhitungan Global

1. **Perhitungan Tanggal Sewa (BR-02):**
   $$\text{Tanggal Akhir} = \text{Tanggal Acuan} + \text{Bulan Akumulasi}$$
   * Menggunakan penjumlahan **bulan kalender penuh**. Jika tanggal hasil tidak ada pada bulan tujuan (misal 31 + 1 bulan di Februari), sistem memotong ke hari terakhir bulan tujuan (28/29 Februari).
   * Sewa dari aplikasi: `anchor_date = start_date`, `accumulated_months = durasi periode`.
   * Sewa manual: `anchor_date = end_date` (input admin), `accumulated_months = 0`.
   * Berbasis hari penuh WIB: sewa berlaku hingga `23:59:59 WIB` pada `end_date` dan berakhir pada `00:00:00 WIB` hari berikutnya.
2. **Perhitungan Harga & Pembulatan (BR-03):**
   $$\text{Total Sewa} = \text{round\_half\_up}\!\left(\text{Harga Bulanan} \times \text{Jumlah Bulan} \times \left(1 - \frac{\text{Persen Diskon}}{100}\right)\right)$$
   * Dihitung sekali untuk seluruh periode, dibulatkan ke Rupiah bulat terdekat (*round half-up*: pecahan $\ge 0.5$ dibulatkan ke atas), disimpan sebagai bilangan bulat (`INTEGER`/`BIGINT`).

---

## 2. Spesifikasi Fungsional per Modul

Format setiap modul memuat **Akses**, **Input & Validasi** (acuan form FE & DTO BE), **Logika Sistem & Efek Samping** (acuan service BE & DB), serta **Kondisi Gagal** (acuan error handling).

---

### Modul 1 — Autentikasi, Akun, & Keamanan Login (`FR-01`)

#### SRS-1.1 Pendaftaran & Login Pengguna
* **Akses:** Pengunjung.
* **Input Registrasi:** `name` (wajib, string, 2–100 karakter), `email` (wajib, format email valid, unik *case-insensitive*), `password` (wajib, minimal 8 karakter). Tanpa verifikasi email.
* **Input Login:** `email` (wajib), `password` (wajib).
* **Logika Sistem:**
  * Password disimpan menggunakan *hashing* kuat (misal bcrypt/Argon2).
  * Akun baru otomatis berstatus `Aktif` dengan peran dasar `Calon Penyewa` (`role = USER`, tanpa sewa aktif).
  * Saat login berhasil, sistem memeriksa flag `must_change_password`: jika `true`, seluruh permintaan ke halaman/endpoint lain diblokir hingga pengguna menyelesaikan `SRS-1.2`.
* **Kondisi Gagal:**
  * Email sudah terdaftar → *"Email sudah terdaftar. Silakan masuk atau gunakan email lain."*
  * Email/password salah → *"Email atau kata sandi tidak sesuai."*
  * Akun berstatus `Nonaktif` → *"Akun Anda sedang dinonaktifkan. Silakan hubungi admin."*

#### SRS-1.2 Wajib Ganti Password & Reset Password oleh Admin
* **Akses:** Admin (memicu reset); Pengguna terkait (mengganti password).
* **Logika Reset oleh Admin:**
  * Admin memilih akun pengguna → sistem menghasilkan password sementara acak (minimal 10 karakter alfanumerik), menyimpannya dalam bentuk *hash*, menetapkan `must_change_password = true`, dan menampilkan password sementara **satu kali** pada respons ke Admin.
  * Mencatat ke `AuditLog` (pelaku, target akun, waktu) **tanpa** mencatat nilai password.
  * *Catatan operasional:* Jika satu-satunya Admin lupa password, pemulihan dilakukan pemilik melalui akses server atau skrip *seed*.
* **Logika Ganti Password:**
  * Pengguna memasukkan `new_password` (min. 8 karakter) dan `confirm_password` (harus cocok).
  * Setelah disimpan, `must_change_password` diubah menjadi `false` dan sesi normal dibuka.

#### SRS-1.3 Penonaktifan & Pengaktifan Kembali Akun
* **Akses:** Admin.
* **Validasi Penonaktifan (Wajib lolos semua):**
  1. Akun tidak memiliki `Lease` berstatus `Aktif`.
  2. Akun tidak memiliki `PaymentTransaction` berstatus `Menunggu Verifikasi`.
  3. Akun tidak memiliki `RefundRequest` berstatus `Menunggu Tinjauan`, `Sedang Ditinjau`, atau `Disetujui` (semua refund harus sudah `Selesai` atau `Ditolak`).
* **Efek:** Status akun berubah `Aktif` $\leftrightarrow$ `Nonaktif`. Sesi login aktif pengguna nonaktif langsung dicabut. Data historis tidak dihapus. Dicatat di `AuditLog`.
* **Kondisi Gagal:** Jika salah satu syarat penonaktifan tidak terpenuhi → *"Akun tidak dapat dinonaktifkan karena masih memiliki sewa aktif, pembayaran menunggu verifikasi, atau refund yang belum selesai."*

---

### Modul 2 — Katalog Kos, Kamar, Harga, & Peraturan (`FR-02`, `FR-03`)

#### SRS-2.1 Informasi Publik Kos & Daftar Kamar
* **Akses:** Semua aktor (termasuk Pengunjung).
* **Output:** Informasi kos, daftar peraturan kos versi aktif, daftar kamar beserta tipe, foto, fasilitas, harga bulanan, persentase diskon (6 bulan & 12 bulan), dan status ketersediaan (`Tersedia`, `Terkunci`, `Terisi`, `Dalam Perawatan`).
* **Aturan UI/FE:** Tombol "Sewa Kamar" hanya aktif untuk kamar `Tersedia` bagi pengguna yang sudah login dengan identitas `Disetujui` dan tidak memiliki sewa `Aktif`.

#### SRS-2.2 Pengelolaan Kamar, Tipe, Harga, Diskon, & Peraturan
* **Akses:** Admin.
* **Input & Validasi:**
  * `RoomType`: nama tipe (wajib, unik), deskripsi, daftar fasilitas.
  * `Room`: nomor/kode kamar (wajib, unik), `room_type_id` (wajib), foto kamar (JPG/PNG, maks. 5 MB per foto), status (`Tersedia` / `Dalam Perawatan`; status `Terkunci` tidak dapat dipilih manual; kamar dengan sewa `Aktif` tidak dapat diubah statusnya manual).
  * `RentalPrice`: `room_type_id`, `monthly_price` (wajib, integer $> 0$).
  * `Discount`: `duration_months` (`6` atau `12`), `discount_percent` (wajib, angka $0 \le x \le 100$, default $0$).
  * `HouseRule`: teks peraturan (wajib). Setiap pembaruan membuat **versi baru** (`version + 1`) agar bukti persetujuan lama tetap merujuk ke versi yang disetujui saat itu.
* **Efek:** Perubahan harga, diskon, status kamar, dan versi peraturan dicatat di `AuditLog`. Perubahan harga/diskon hanya berlaku untuk transaksi baru.

---

### Modul 3 — Verifikasi Identitas (`FR-04`, `FR-05`)

#### SRS-3.1 Pengisian & Unggah Dokumen Identitas
* **Akses:** Calon Penyewa (status `Belum Diunggah` atau `Perlu Perbaikan`); Penyewa (hanya jika status diubah admin menjadi `Perlu Perbaikan`).
* **Input & Validasi:**
  * `full_name` (wajib, 2–100 karakter), `phone_number` (wajib, format telepon valid), `id_number` (wajib, NIK/nomor identitas, alfanumerik 6–32 karakter), `document_file` (wajib, JPG/PNG/PDF, maks. 5 MB).
* **Logika & Efek:**
  * Berkas disimpan di *private storage*. Unggah ulang membuat entri riwayat baru (dokumen lama tidak dihapus).
  * Status identitas berubah menjadi `Menunggu Verifikasi`.

#### SRS-3.2 Pemeriksaan & Keputusan Identitas oleh Admin
* **Akses:** Admin.
* **Penanda Risiko Otomatis (Ditampilkan di UI Admin):**
  * Sistem memeriksa `id_number` pada akun yang ditinjau dan menampilkan *badge* peringatan jika:
    1. `id_number` sedang digunakan pada `Lease` berstatus `Aktif` milik akun lain.
    2. `id_number` pernah tercatat pada akun lain yang berstatus `Ditolak Final` atau akun `Nonaktif`.
* **Input Keputusan:**
  * `Disetujui`: alasan opsional.
  * `Perlu Perbaikan`: `reason` dan `fix_instruction` **wajib** diisi.
  * `Ditolak Final`: `reason` **wajib** diisi.
  * *Pemintaan pembaruan pada identitas `Disetujui`:* Admin dapat mengubah `Disetujui` $\rightarrow$ `Perlu Perbaikan` dengan `reason` **wajib**. Perubahan ini tidak memengaruhi sewa aktif atau transaksi berjalan milik penyewa.
* **Efek:** Status identitas diperbarui, tercatat di `AuditLog`, dan membuat `Notification` ke pengguna.

---

### Modul 4 — Penyewaan Langsung, Pembayaran Simulasi, & Penguncian Kamar (`FR-06`, `FR-07`, `FR-08`, `FR-09`, `FR-10`, `FR-11`)

#### SRS-4.1 Pemilihan Kamar, Rincian Harga, & Persetujuan Peraturan
* **Akses:** Calon Penyewa dengan identitas `Disetujui` dan tanpa sewa `Aktif`.
* **Input:** `room_id` (status harus `Tersedia`), `duration_months` (`1`, `6`, atau `12`), `rule_acknowledged` (checkbox wajib `true`).
* **Output Preview:** Menampilkan rincian `Harga Bulanan`, `Durasi`, `Diskon (%)`, dan `Total Sewa` (hasil pembulatan *round half-up*), beserta penanda jelas **"Simulasi Pembayaran — Bukan Transaksi Uang Sungguhan"**.

#### SRS-4.2 Pengiriman Simulasi Pembayaran Sewa Awal & Penguncian Atomik
* **Akses:** Calon Penyewa (memenuhi `SRS-4.1`).
* **Input (dikirim bersamaan via *multipart request*):**
  * `room_id`, `duration_months`, `rule_acknowledged = true`, `payment_method` (`TRANSFER_BANK` atau `EWALLET`), `proof_file` (wajib, JPG/PNG/PDF, maks. 5 MB).
* **Urutan Validasi & Transaksi Atomik (Wajib di Backend):**
  1. Validasi format & ukuran `proof_file` **sebelum** membuka kunci kamar.
  2. Cek batas transaksi ganda: pengguna belum memiliki transaksi sewa awal berstatus `Menunggu Verifikasi`.
  3. Mulai transaksi database dengan *row-level lock* pada baris `Room` (`SELECT ... FOR UPDATE`).
  4. Validasi ulang: `Room.status == Tersedia` dan tidak ada transaksi sewa awal `Menunggu Verifikasi` untuk kamar tersebut.
  5. Validasi keras BR-11: `id_number` pengguna tidak sedang dipakai pada `Lease` berstatus `Aktif` mana pun.
  6. Simpan `proof_file` ke *private storage*.
  7. Ubah `Room.status` $\rightarrow$ `Terkunci`.
  8. Simpan `RuleAcknowledgment` (`user_id`, `house_rule_version`, `timestamp`).
  9. Hitung & kunci `amount` (integer Rupiah), buat `PaymentTransaction` (`type = INITIAL_RENT`, `status = Menunggu Verifikasi`, `is_simulation = true`), dan buat `TransactionReceipt`.
  10. *Commit* transaksi. Jika ada kegagalan pada langkah mana pun (termasuk gagal simpan berkas), *rollback* seluruh transaksi dan **hapus berkas sementara** agar tidak ada *orphan file* maupun status sukses palsu.
* **Kondisi Gagal:**
  * Kamar sudah diambil/terkunci → *"Maaf, kamar ini baru saja dipesan oleh pengguna lain. Silakan pilih kamar lain."*
  * Pelanggaran BR-11 → *"Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin."*
  * Transaksi ganda → *"Anda masih memiliki pembayaran sewa awal yang menunggu verifikasi. Batalkan transaksi sebelumnya atau tunggu keputusan admin."*
  * Berkas tidak valid → *"Bukti pembayaran harus berformat JPG, PNG, atau PDF dengan ukuran maksimal 5 MB."*

#### SRS-4.3 Pembatalan Mandiri Pembayaran oleh Pengguna
* **Akses:** Pemilik transaksi (`Calon Penyewa` atau `Penyewa`).
* **Prasyarat:** `PaymentTransaction.status == Menunggu Verifikasi`.
* **Efek Atomik:**
  * `PaymentTransaction.status` $\rightarrow$ `Dibatalkan` (tidak dihapus).
  * Jika `INITIAL_RENT`: `Room.status` $\rightarrow$ `Tersedia`.
  * Jika `SERVICE_BILL`: `ServiceBill.status` $\rightarrow$ `Belum Dibayar` (jika hari ini $\le$ jatuh tempo) atau `Terlambat` (jika sudah lewat jatuh tempo).
  * Jika `RENEWAL`: jika tanggal hari ini (WIB) sudah melewati `Lease.end_date`, ubah `Lease.status` $\rightarrow$ `Berakhir` dan cabut peran `Penyewa`.
  * Catat di `AuditLog`.

#### SRS-4.4 Verifikasi Pembayaran oleh Admin & Aktivasi Penyewa
* **Akses:** Admin.
* **Prasyarat:** `PaymentTransaction.status == Menunggu Verifikasi`.
* **Input:**
  * `Disetujui`: tanpa alasan wajib.
  * `Ditolak`: `rejection_reason` **wajib** memilih/mengisi alasan sah (`Bukti tidak terbaca`, `Nominal tidak sesuai`, atau `Bukti tidak valid`).
* **Efek Atomik saat `Disetujui`:**
  * `PaymentTransaction.status` $\rightarrow$ `Disetujui`, `approved_at = now(WIB)`.
  * Jika `INITIAL_RENT`: buat `Lease` (`status = Aktif`, `start_date = today(WIB)`, `anchor_date = today(WIB)`, `accumulated_months = duration_months`, `end_date = anchor_date + accumulated_months`, `is_manual = false`), ubah `Room.status` $\rightarrow$ `Terisi`, aktifkan peran `Penyewa`.
  * Jika `RENEWAL`: buat `LeaseRenewal`, tambahkan `duration_months` ke `Lease.accumulated_months`, hitung ulang `Lease.end_date`.
  * Jika `SERVICE_BILL`: ubah `ServiceBill.status` $\rightarrow$ `Lunas`.
  * Perbarui status pada `TransactionReceipt`, catat `AuditLog`, dan kirim `Notification` ke pengguna.
* **Efek Atomik saat `Ditolak`:**
  * `PaymentTransaction.status` $\rightarrow$ `Ditolak`, simpan `rejection_reason`.
  * Terapkan efek pelepasan yang sama seperti pembatalan mandiri pada `SRS-4.3` (kamar `Tersedia`, tagihan kembali `Belum Dibayar`/`Terlambat`, atau sewa `Berakhir` jika perpanjangan ditolak lewat tanggal akhir).
  * Catat `AuditLog` dan kirim `Notification`.

#### SRS-4.5 Bukti Transaksi & Riwayat
* **Akses:** Pemilik transaksi (termasuk mantan penyewa secara *read-only*) dan Admin.
* **Isi Bukti (`TransactionReceipt`):** ID transaksi, waktu pencatatan (WIB), jenis transaksi, keterangan (kamar & periode untuk sewa), metode simulasi, nominal bulat (IDR), status terkini, dan label tegas **"TRANSAKSI SIMULASI (MVP)"**. Dapat dilihat di layar dan diunduh (PDF/print view).

---

### Modul 5 — Pembuatan Sewa Manual oleh Admin (`FR-21`)

#### SRS-5.1 Buat Sewa Manual
* **Akses:** Admin.
* **Input & Validasi:**
  * `user_id` (wajib): identitas akun harus berstatus `Disetujui`, akun `Aktif`, tidak punya sewa `Aktif`, dan `id_number` lolos BR-11.
  * `room_id` (wajib): `Room.status` harus `Tersedia` (bukan `Terkunci`).
  * `start_date` (wajib): format tanggal, $\le \text{today(WIB)}$.
  * `end_date` (wajib): format tanggal, $\ge \text{today(WIB)}$ dan $\ge \text{start\_date}$.
* **Efek Atomik:**
  * Tanpa membuat `PaymentTransaction`.
  * Buat `Lease` (`status = Aktif`, `start_date`, `anchor_date = end_date`, `accumulated_months = 0`, `end_date`, `is_manual = true`).
  * Ubah `Room.status` $\rightarrow$ `Terisi` dan berikan peran `Penyewa` pada akun.
  * Catat di `AuditLog` dan kirim `Notification` ke pengguna.

---

### Modul 6 — Perpanjangan Sewa (`FR-16`)

#### SRS-6.1 Pengajuan Perpanjangan Sewa
* **Akses:** Penyewa (`Lease.status == Aktif`). Tetap diizinkan meskipun status identitas sedang `Perlu Perbaikan`.
* **Validasi Prasyarat:**
  1. Tanggal saat ini $\le \text{Lease.end\_date}$ (maks. `23:59:59 WIB`).
  2. Tidak ada `PaymentTransaction` bertipe `RENEWAL` berstatus `Menunggu Verifikasi` pada sewa ini.
  3. Tidak ada `RefundRequest` berstatus `Menunggu Tinjauan` atau `Sedang Ditinjau` pada sewa ini.
* **Input:** `duration_months` (`1`, `6`, `12`), `rule_acknowledged = true`, `payment_method`, `proof_file` (JPG/PNG/PDF, maks. 5 MB).
* **Logika:** Harga dihitung dari tarif & diskon yang berlaku saat pengiriman. Berkas disimpan, transaksi `RENEWAL` dibuat (`Menunggu Verifikasi`), dan bukti transaksi dihasilkan. Tidak ada penguncian kamar.

---

### Modul 7 — Refund Pembayaran Sewa (`FR-12`, `FR-13`)

#### SRS-7.1 Pengajuan & Pengajuan Ulang Refund
* **Akses:** Penyewa (`Lease.status == Aktif`).
* **Input:** `payment_transaction_id`, `reason` (wajib, min. 10 karakter), `destination_type` (`BANK` atau `EWALLET`), `destination_number` (wajib, digit 6–30 karakter), `destination_account_name` (wajib, 2–100 karakter).
* **Validasi Sistem:**
  1. Transaksi milik pengguna, berstatus `Disetujui`, dan bertipe `INITIAL_RENT` atau `RENEWAL` (bukan `SERVICE_BILL` dan bukan sewa manual).
  2. Jika `INITIAL_RENT`: tidak boleh ada transaksi `RENEWAL` berstatus `Disetujui` atau `Menunggu Verifikasi` pada sewa tersebut.
  3. Jika `RENEWAL`: hanya transaksi perpanjangan **terbaru** pada sewa tersebut yang boleh di-refund.
  4. Belum ada `RefundRequest` berstatus `Menunggu Tinjauan`, `Sedang Ditinjau`, `Disetujui`, atau `Selesai` atas transaksi tersebut.
  5. **Validasi Jendela Waktu & Batas Percobaan:**
     * *Pengajuan ke-1:* `now(WIB) <= transaction.approved_at + 24 jam`.
     * *Pengajuan ke-2 (ulang):* Hanya jika pengajuan ke-1 berstatus `Ditolak` **dan** `now(WIB) <= first_refund.decided_at + 24 jam`.
     * *Pengajuan ke-3 dst:* Ditolak sistem (*"Batas pengajuan ulang refund untuk transaksi ini telah habis."*).
* **Efek:** Membuat entri `RefundRequest` baru (`attempt_number = 1` atau `2`, `status = Menunggu Tinjauan`, `submitted_at = now(WIB)`). Data lama tidak ditimpa.

#### SRS-7.2 Pemrosesan Refund oleh Admin
* **Akses:** Admin.
* **Transisi & Logika:**
  * `Menunggu Tinjauan` $\rightarrow$ `Sedang Ditinjau` (Admin mulai memeriksa).
  * `Menunggu Tinjauan`/`Sedang Ditinjau` $\rightarrow$ `Ditolak`: alasan **wajib** dan hanya sah untuk **data tujuan tidak valid**. Catat `decided_at = now(WIB)`. Kirim `Notification` (menyertakan info hak mengajukan ulang 1 kali dalam 24 jam jika ini percobaan ke-1).
  * `Menunggu Tinjauan`/`Sedang Ditinjau` $\rightarrow$ `Disetujui`:
    * Jika `INITIAL_RENT`: `Lease.status` $\rightarrow$ `Dibatalkan`, cabut peran `Penyewa`, `Room.status` $\rightarrow$ `Tersedia`. (Tagihan belum lunas ditangani manual oleh Admin; jika ada tagihan `Menunggu Verifikasi`, Admin wajib menolak pembayarannya dulu sebelum membatalkan tagihan).
    * Jika `RENEWAL`: kurangi `Lease.accumulated_months` sebesar durasi perpanjangan, hitung ulang `Lease.end_date`. Jika `today(WIB) > new_end_date`, ubah `Lease.status` $\rightarrow$ `Berakhir` dan cabut peran `Penyewa`.
  * `Disetujui` $\rightarrow$ `Selesai`: Admin menandai simulasi pengembalian selesai dicatat.
* **Privasi (NFR-02):** Pada tampilan riwayat/daftar, `destination_number` ditampilkan sebagian (*masked*, misal `******1234`), kecuali pada layar pemrosesan detail milik Admin yang terautentikasi. Dilarang menulis `destination_number` ke log aplikasi/server.

---

### Modul 8 — Layanan Tambahan & Tagihan (`FR-14`)

#### SRS-8.1 Pengelolaan Layanan & Pembuatan Tagihan
* **Akses:** Admin.
* **Master Layanan (`AdditionalService`):** Admin mengelola nama layanan (misal Wi-Fi), tarif default (integer Rupiah), siklus, dan sifat (wajib/opsional) secara dinamis di aplikasi.
* **Pembuatan Tagihan (`ServiceBill`):** Admin memilih penyewa dengan sewa `Aktif`, jenis layanan, periode (misal "Desember 2026"), nominal (integer $> 0$), dan `due_date`. Status awal `Belum Dibayar`. Mengirim `Notification` ke penyewa.

#### SRS-8.2 Pembayaran & Pembatalan Tagihan
* **Pembayaran (Penyewa & Mantan Penyewa):**
  * Berlaku untuk tagihan berstatus `Belum Dibayar` atau `Terlambat`.
  * Tanpa centang peraturan kos. Input: `payment_method`, `proof_file` (JPG/PNG/PDF, maks. 5 MB).
  * Status tagihan $\rightarrow$ `Menunggu Verifikasi`; transaksi `SERVICE_BILL` dibuat. Dapat dibatalkan mandiri oleh pengguna sebelum diverifikasi admin (`SRS-4.3`).
* **Pembatalan Tagihan (Admin):**
  * Hanya diperbolehkan jika status tagihan `Belum Dibayar` atau `Terlambat` (diblokir jika `Menunggu Verifikasi` agar tidak ada pembayaran menggantung).
  * `cancel_reason` **wajib** diisi. Status $\rightarrow$ `Dibatalkan`. Dicatat di `AuditLog` dan kirim `Notification`.

---

### Modul 9 — Pengaduan Penghuni (`FR-15`)

* **Buat Pengaduan (Penyewa Aktif):** Input `title` (wajib, 5–120 karakter), `description` (wajib), `attachment` (opsional, JPG/PNG, maks. 5 MB). Status awal: `Diajukan`. Mantan penyewa hanya dapat melihat riwayat (*read-only*).
* **Tindak Lanjut (Admin):** Mengubah status `Diajukan` $\rightarrow$ `Diproses` $\rightarrow$ `Selesai` (tanpa *reopen*). Menambahkan catatan dengan flag `is_internal` (`true` hanya terlihat Admin; `false` terlihat Penyewa). Perubahan status memicu `Notification` dan `AuditLog`.

---

### Modul 10 — Dashboard, Pengingat, Notifikasi, & Laporan (`FR-18`, `FR-19`, `FR-20`)

* **Dashboard Admin:** Menampilkan ringkasan 4 status kamar (dengan durasi lama `Terkunci`), jumlah penyewa aktif, antrean verifikasi identitas & pembayaran (dengan *badge* **"Terlambat ditinjau"** jika `now(WIB) - submitted_at > 24 jam`), antrean refund (dengan *badge* **"Terlambat ditinjau"** jika `now(WIB) - submitted_at > 48 jam`), tagihan `Belum Dibayar`/`Terlambat`, pengaduan belum `Selesai`, sewa mendekati berakhir, serta kamar dari sewa `Berakhir` yang masih `Terisi`.
* **Portal Notifikasi (`Notification`):** Setiap pengguna melihat daftar notifikasi perubahan status (identitas, pembayaran, refund, pengaduan, tagihan baru, sewa manual) serta pengingat masa sewa (H-7 & H-3) dan tagihan belum lunas, dengan status `is_read` (`true`/`false`).
* **Laporan & Ekspor (Admin):** Rekap transaksi, pembayaran, refund, tagihan, sewa (dengan kolom penanda `dibuat manual`), dan pengaduan. Filter wajib: `date_from`, `date_to`, `type`, `status`. Format ekspor wajib: **CSV** dan **PDF**.

---

## 3. Spesifikasi Pekerjaan Terjadwal (*Scheduled Jobs*)

Seluruh *job* dijalankan setiap hari pada pukul **00:00 WIB** (bersifat idempoten jika dijalankan ulang):

| Nama Job | Jadwal | Kondisi Target | Aksi Sistem |
| --- | --- | --- | --- |
| `ExpireLeasesJob` | 00:00 WIB | `Lease.status == Aktif` AND `end_date < today(WIB)` AND tidak ada transaksi `RENEWAL` berstatus `Menunggu Verifikasi` | Ubah `Lease.status` $\rightarrow$ `Berakhir`; cabut peran `Penyewa`; biarkan `Room.status = Terisi`; catat `AuditLog` (`actor = SYSTEM`); kirim `Notification`. |
| `MarkOverdueBillsJob` | 00:00 WIB | `ServiceBill.status == Belum Dibayar` AND `due_date < today(WIB)` | Ubah `ServiceBill.status` $\rightarrow$ `Terlambat`; kirim `Notification` pengingat ke pengguna. |
| `LeaseReminderJob` | 00:00 WIB | `Lease.status == Aktif` AND `(end_date - today(WIB)) IN (7, 3)` | Buat entri `Notification` pengingat masa sewa (H-7 / H-3) bagi penyewa (dicegah duplikasi per hari). |

*Catatan:* Penanda **"Terlambat ditinjau"** (>24 jam untuk verifikasi, >48 jam untuk refund) dihitung dinamis saat data dashboard dibaca (*query-time*) agar selalu akurat tanpa perlu *cron job* tambahan.

---

## 4. Ringkasan State Machine (Acuan Validasi Backend & UI)

| Entitas | Status Valid | Transisi Terlarang / Kunci Penting |
| --- | --- | --- |
| `User.status` | `Aktif`, `Nonaktif` | Tidak boleh `Nonaktif` jika ada sewa `Aktif`, pembayaran `Menunggu Verifikasi`, atau refund belum final. |
| `IdentityDocument` | `Belum Diunggah`, `Menunggu Verifikasi`, `Perlu Perbaikan`, `Disetujui`, `Ditolak Final` | `Ditolak Final` bersifat terminal di aplikasi. |
| `Room` | `Tersedia`, `Terkunci`, `Terisi`, `Dalam Perawatan` | `Terkunci` hanya oleh Sistem. Kamar dengan sewa `Aktif` tidak dapat diubah manual. |
| `Lease` | `Aktif`, `Berakhir`, `Dibatalkan` | `Berakhir` & `Dibatalkan` bersifat terminal. |
| `PaymentTransaction` | `Menunggu Verifikasi`, `Disetujui`, `Ditolak`, `Dibatalkan` | Hanya `Menunggu Verifikasi` yang dapat diputuskan Admin atau dibatalkan Pengguna. Tidak pernah dihapus. |
| `RefundRequest` | `Menunggu Tinjauan`, `Sedang Ditinjau`, `Disetujui`, `Ditolak`, `Selesai` | `Ditolak` & `Selesai` bersifat terminal. Maks. 2 entri per transaksi (1 `Ditolak`, 1 ulang). |
| `ServiceBill` | `Belum Dibayar`, `Terlambat`, `Menunggu Verifikasi`, `Lunas`, `Dibatalkan` | `Dibatalkan` hanya dari `Belum Dibayar`/`Terlambat`, tidak dari `Menunggu Verifikasi`. |
| `Complaint` | `Diajukan`, `Diproses`, `Selesai` | Tidak ada *reopen* dari `Selesai`. |

---

## 5. Kamus Data Konseptual (Acuan Skema Database SDD)

| Entitas | Atribut Utama | Constraint & Relasi Kunci |
| --- | --- | --- |
| `User` | `id`, `name`, `email`, `password_hash`, `role` (`ADMIN`/`USER`), `status`, `must_change_password`, `created_at` | `email` UNIQUE. Peran `Penyewa` diturunkan dari keberadaan `Lease` berstatus `Aktif`. |
| `TenantProfile` | `id`, `user_id`, `full_name`, `phone_number`, `updated_at` | 1:1 dengan `User`. |
| `IdentityDocument` | `id`, `user_id`, `id_number`, `file_path`, `status`, `reason`, `fix_instruction`, `verified_by`, `verified_at`, `version` | 1:N dengan `User` (riwayat unggah tersimpan; baris terbaru menjadi status aktif). Index pada `id_number`. |
| `RoomType` | `id`, `name`, `description`, `facilities` | `name` UNIQUE. |
| `Room` | `id`, `room_type_id`, `room_number`, `photos`, `status` | `room_number` UNIQUE. |
| `RentalPrice` | `id`, `room_type_id`, `monthly_price` (INT), `updated_at` | 1:1 dengan `RoomType`. |
| `Discount` | `id`, `duration_months` (`6`/`12`), `discount_percent` (DECIMAL), `updated_at` | `duration_months` UNIQUE. |
| `HouseRule` | `id`, `version` (INT), `content`, `created_at` | `version` UNIQUE. |
| `RuleAcknowledgment` | `id`, `user_id`, `house_rule_id`, `payment_transaction_id`, `acknowledged_at` | Merujuk versi aturan yang disetujui. |
| `Lease` | `id`, `user_id`, `room_id`, `start_date`, `anchor_date`, `accumulated_months` (INT), `end_date`, `status`, `is_manual` (BOOL), `created_by` | Partial UNIQUE: maks. 1 `Aktif` per `user_id` dan maks. 1 `Aktif` per `room_id`. |
| `LeaseRenewal` | `id`, `lease_id`, `payment_transaction_id`, `duration_months` (INT), `previous_end_date`, `new_end_date`, `is_refunded` (BOOL) | Merujuk `Lease` dan `PaymentTransaction`. |
| `PaymentTransaction` | `id`, `transaction_code`, `user_id`, `type` (`INITIAL_RENT`/`RENEWAL`/`SERVICE_BILL`), `room_id` (nullable), `lease_id` (nullable), `service_bill_id` (nullable), `duration_months` (nullable), `amount` (INT), `payment_method`, `proof_file_path`, `status`, `rejection_reason`, `is_simulation` (BOOL), `submitted_at`, `decided_by`, `decided_at` | `transaction_code` UNIQUE. Partial UNIQUE: maks. 1 `Menunggu Verifikasi` bertipe `INITIAL_RENT` per `room_id` dan per `user_id`; maks. 1 `Menunggu Verifikasi` bertipe `RENEWAL` per `lease_id`. |
| `TransactionReceipt` | `id`, `payment_transaction_id`, `receipt_number`, `summary_snapshot`, `generated_at` | 1:1 dengan `PaymentTransaction`. |
| `RefundRequest` | `id`, `payment_transaction_id`, `user_id`, `attempt_number` (`1`/`2`), `reason`, `destination_type`, `destination_number`, `destination_account_name`, `amount` (INT), `status`, `decision_reason`, `submitted_at`, `decided_by`, `decided_at`, `completed_at` | UNIQUE (`payment_transaction_id`, `attempt_number`). |
| `AdditionalService` | `id`, `name`, `default_price` (INT), `billing_cycle`, `is_mandatory` (BOOL), `is_active` (BOOL) | Dikelola dinamis oleh Admin. |
| `ServiceBill` | `id`, `lease_id`, `user_id`, `additional_service_id`, `period_label`, `amount` (INT), `due_date`, `status`, `cancel_reason` | Merujuk `Lease` dan `User`. |
| `Complaint` | `id`, `lease_id`, `user_id`, `title`, `description`, `attachment_path`, `status`, `created_at`, `resolved_at` | Catatan tindak lanjut disimpan pada tabel anak `ComplaintNote` (`complaint_id`, `author_id`, `note`, `is_internal`, `created_at`). |
| `Notification` | `id`, `user_id`, `type`, `title`, `message`, `reference_id`, `is_read` (BOOL), `created_at` | Diurutkan terbaru lebih dulu. |
| `AuditLog` | `id`, `actor_id` (nullable untuk `SYSTEM`), `action`, `entity_type`, `entity_id`, `metadata_json`, `created_at` | Append-only (tidak pernah diubah/dihapus). Dilarang menyimpan password atau nomor rekening refund. |

---

## 6. Persyaratan Nonfungsional Terukur (NFR)

* **Keamanan (`NFR-01`):**
  * Password di-*hash* (bcrypt cost $\ge 10$ atau Argon2id).
  * Proteksi IDOR di setiap endpoint detail/unduh: wajib verifikasi `resource.user_id == auth.user_id` kecuali peran `ADMIN`.
  * Validasi *MIME type* (bukan hanya ekstensi file) untuk unggahan JPG/PNG/PDF maks. 5 MB.
  * Seluruh komunikasi wajib menggunakan HTTPS pada lingkungan produksi; perlindungan standar terhadap SQL Injection, XSS, dan CSRF.
* **Privasi (`NFR-02`):**
  * Dokumen identitas dan bukti pembayaran disimpan di direktori/bucket privat.
  * `destination_number` pada refund di-*masking* di tampilan daftar/riwayat (`******` + 4 digit terakhir) dan dikecualikan dari log teknis.
* **Integritas & Konkurensi (`NFR-03`, `NFR-06`):**
  * Penguncian kamar menggunakan transaksi database ACID dengan *pessimistic lock* (`FOR UPDATE`) atau *partial unique index* sehingga dua request bersamaan pada kamar sama menjamin tepat 1 sukses dan 1 gagal bersih.
  * Kegagalan penyimpanan berkas atau database memicu *rollback* penuh dan pembersihan berkas sementara.
* **Performa & Responsivitas (`NFR-04`, `NFR-05`):**
  * Waktu respons API standar $\le 500\text{ ms}$ pada kondisi normal; unggah berkas dan ekspor laporan $\le 5\text{ detik}$.
  * Tata letak antarmuka responsif untuk lebar layar seluler ($\ge 360\text{ px}$) hingga desktop ($\ge 1280\text{ px}$).
* **Kejelasan Simulasi (`NFR-09`):**
  * Setiap layar pembayaran, status transaksi, bukti transaksi, dan pengajuan refund MVP menampilkan *banner* atau *badge* eksplisit bahwa proses merupakan simulasi.

---

## 7. Matriks Keterlacakan (PRD $\rightarrow$ SRS)

| PRD (FR) | Spesifikasi SRS | Aturan Bisnis Tercakup |
| --- | --- | --- |
| FR-01 | SRS-1.1, SRS-1.2, SRS-1.3 | BR-08, BR-19, BR-23 |
| FR-02, FR-03 | SRS-2.1, SRS-2.2 | BR-03, BR-04, BR-06, BR-16, BR-21 |
| FR-04, FR-05 | SRS-3.1, SRS-3.2 | BR-08, BR-09, BR-10, BR-11 |
| FR-06 s.d. FR-11 | SRS-4.1 s.d. SRS-4.5 | BR-02 s.d. BR-07, BR-11, BR-12, BR-13, BR-15 |
| FR-12, FR-13 | SRS-7.1, SRS-7.2 | BR-14 |
| FR-14 | SRS-8.1, SRS-8.2, `MarkOverdueBillsJob` | BR-16, BR-19 |
| FR-15 | Modul 9 | BR-17, BR-19 |
| FR-16 | SRS-6.1, SRS-4.3, SRS-4.4 | BR-02, BR-18 |
| FR-17 | `ExpireLeasesJob` | BR-02, BR-19 |
| FR-18, FR-19, FR-20 | Modul 10, `LeaseReminderJob` | BR-06, BR-14, BR-20, BR-21 |
| FR-21 | SRS-5.1 | BR-02, BR-11, BR-22 |