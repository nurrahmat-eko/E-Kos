# E-Kos — Product Requirements Document (PRD)

_Sistem Informasi Penyewaan dan Pengelolaan Kos · Tagline: Cari Kos, Pesan Mudah, Tinggal Nyaman._

| Informasi           | Keterangan                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Nama produk         | E-Kos                                                                                         |
| Jenis aplikasi      | Aplikasi web                                                                                  |
| Status              | Draft final sebagai dasar penyusunan SRS dan SDD. Keputusan yang belum final ada di Bagian 16 |
| Pengguna utama      | Calon penyewa, penyewa, dan admin/pemilik kos                                                 |
| Model bisnis        | Satu pemilik dan satu lokasi kos                                                              |
| Model penyewaan MVP | Sewa langsung pada kamar kosong dengan pembayaran penuh, tanpa booking                        |
| Pembayaran MVP      | Simulasi pembayaran dengan unggah bukti dan verifikasi admin                                  |
| Pembayaran lanjutan | QRIS real-time (Bagian 15.1)                                                                  |

**Cara membaca dokumen.** Bagian 1–14 mendefinisikan MVP. Bagian 15 memuat pengembangan fitur (QRIS real-time, booking, dan chatbot). Bagian 16 mencatat keputusan yang masih terbuka beserta keputusan yang telah ditetapkan.

---

## 1. Pendahuluan

### 1.1 Latar Belakang

Pengelolaan kos secara manual menyulitkan pemilik dalam mengelola informasi kamar, memverifikasi identitas calon penyewa, mencatat pembayaran, memantau tagihan, dan menangani pengaduan penghuni. Di sisi calon penyewa, informasi kamar, harga, fasilitas, peraturan, dan ketersediaan perlu disampaikan secara jelas agar proses dari pencarian hingga penyewaan menjadi mudah.

E-Kos adalah aplikasi web yang mengintegrasikan pencarian kamar, verifikasi identitas, penyewaan langsung pada kamar kosong, simulasi pembayaran dengan unggah bukti, pengelolaan tagihan, refund, pengaduan, pencatatan sewa manual untuk penghuni di luar aplikasi, dan perpanjangan masa sewa. Sistem dirancang untuk satu pemilik pada satu lokasi. Pada tahap awal pembayaran berupa simulasi yang diverifikasi admin. Pembayaran sungguhan melalui QRIS dikembangkan pada tahap lanjutan (Bagian 15.1).

### 1.2 Tujuan Produk

1. Memudahkan calon penyewa menemukan informasi kamar dan layanan kos.
2. Memungkinkan calon penyewa yang identitasnya telah diverifikasi menyewa kamar kosong secara langsung melalui aplikasi.
3. Membantu admin mengelola kamar, verifikasi identitas, penyewaan (termasuk pencatatan sewa manual), dan pembayaran.
4. Menyediakan pencatatan transaksi beserta bukti transaksi otomatis.
5. Memudahkan pengelolaan tagihan layanan tambahan, seperti Wi-Fi.
6. Menyediakan pengajuan refund yang tercatat dan dapat dipantau statusnya.
7. Menyediakan fasilitas pengaduan dan pemantauan status penyelesaian.
8. Membantu penyewa memantau masa sewa dan memperpanjangnya.
9. Menyediakan dashboard untuk memantau aktivitas dan pekerjaan yang memerlukan tindakan admin.

### 1.3 Ruang Lingkup Produk

E-Kos berfokus pada satu lokasi kos milik satu pemilik. Sistem bukan marketplace banyak pemilik. Admin memiliki kendali penuh atas data kamar, harga, verifikasi, tagihan, pengaduan, dan pengelolaan akun pengguna.

Sistem memiliki dua peran akun: **Admin** dan **Penyewa**. Akun terdaftar yang belum memiliki peran Penyewa disebut **calon penyewa**. Hanya pengguna dengan identitas yang sudah disetujui yang dapat memilih kamar dan membayar sewa awal. Peran Penyewa diberikan setelah pembayaran sewa awal disetujui admin atau setelah admin membuat sewa manual. Penyewaan terjadi seketika pada kamar yang kosong; tidak ada reservasi di muka pada MVP.

### 1.4 Asumsi dan Batasan

1. Sistem mengelola satu lokasi dan satu pemilik.
2. Satu penyewa menghuni satu kamar. Penyewa sama dengan penghuni, dan satu penyewa hanya memiliki satu sewa aktif.
3. Kamar hanya dapat disewa jika berstatus Tersedia pada saat penyewaan dilakukan.
4. Pembayaran MVP berupa simulasi dengan unggah bukti pembayaran. Tidak ada uang sungguhan yang berpindah melalui aplikasi.
5. Verifikasi identitas dan verifikasi pembayaran dilakukan manual oleh admin.
6. Mata uang Rupiah (disimpan sebagai bilangan bulat tanpa desimal). Seluruh waktu sistem memakai zona waktu tunggal **WIB**.
7. Penyewa boleh menempati kamar sejak sewa berstatus Aktif. Serah terima kunci dan penanganan penghuni yang terlambat _checkout_ dilakukan admin di luar aplikasi.
8. Batasan MVP: tidak ada reservasi, DP, atau pemesanan di muka melalui alur pembayaran aplikasi, dan tidak ada notifikasi eksternal.

### 1.5 Istilah

| Istilah               | Definisi                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Calon penyewa         | Akun terdaftar yang belum memiliki peran Penyewa, termasuk yang identitasnya sedang diverifikasi atau mantan penyewa yang sewanya telah berakhir/dibatalkan. |
| Penyewa               | Pengguna dengan sewa aktif. Peran diberikan setelah pembayaran sewa awal disetujui atau setelah admin membuat sewa manual.                                   |
| Admin                 | Pemilik kos atau pihak yang diberi kewenangan penuh mengelola sistem.                                                                                        |
| Penyewaan langsung    | Penyewaan kamar berstatus Tersedia saat itu juga, tanpa reservasi di muka.                                                                                   |
| Sewa manual           | Sewa yang dibuat langsung oleh admin untuk penghuni di luar alur pembayaran aplikasi (seperti penghuni lama atau kesepakatan DP di luar aplikasi).           |
| Penguncian kamar      | Status sementara Terkunci selama pembayaran sewa awal menunggu keputusan admin, untuk mencegah penyewaan ganda.                                              |
| Verifikasi identitas  | Pemeriksaan admin terhadap data dan dokumen identitas pengguna.                                                                                              |
| Verifikasi pembayaran | Pemeriksaan dan keputusan admin terhadap catatan dan bukti pembayaran simulasi.                                                                              |
| Penolakan sementara   | Keputusan yang meminta pengguna memperbaiki dokumen atau data identitas.                                                                                     |
| Refund                | Pengajuan pengembalian pembayaran sewa yang dicatat melalui sistem. Pada MVP, proses ini disimulasikan.                                                      |
| Masa sewa             | Periode dari tanggal mulai sampai tanggal akhir yang tercatat pada sewa, dihitung berbasis hari penuh (WIB).                                                 |
| Tanggal acuan         | Tanggal jangkar yang disimpan pada sewa sebagai dasar perhitungan tanggal akhir bersama bulan akumulasi.                                                     |
| MVP                   | Minimum Viable Product, versi awal dengan fitur inti yang wajib tersedia.                                                                                    |

---

## 2. Permasalahan dan Solusi

| Permasalahan                                                                 | Solusi E-Kos                                                                                      |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Informasi kamar dan harga tersebar atau harus ditanyakan langsung.           | Halaman informasi kamar, fasilitas, harga, dan aturan kos.                                        |
| Admin kesulitan memantau identitas dan pembayaran yang menunggu keputusan.   | Antrean verifikasi beserta status, lama menunggu, dan penanda terlambat ditinjau pada dashboard.  |
| Kamar dapat disewa ganda.                                                    | Penyewaan hanya pada kamar Tersedia, dengan penguncian kamar saat pembayaran dikirim.             |
| Verifikasi identitas tanpa alur terstruktur.                                 | Unggah dokumen, status verifikasi, alasan penolakan, dan unggah ulang.                            |
| Pembayaran sulit dilacak dan diverifikasi.                                   | Simulasi pembayaran dengan unggah bukti, verifikasi admin, riwayat transaksi, dan bukti otomatis. |
| Penghuni lama sulit dicatat ke dalam sistem tanpa membayar ulang.            | Fitur buat sewa manual oleh admin yang tercatat di audit log.                                     |
| Pengembalian pembayaran tidak tercatat.                                      | Pengajuan refund dengan tujuan pengembalian, batas waktu, pengajuan ulang terbatas, dan status.   |
| Tagihan layanan tambahan tidak terpantau.                                    | Pencatatan tagihan, status keterlambatan, dan verifikasi pembayarannya.                           |
| Pengaduan sulit dipantau.                                                    | Status pengaduan dan catatan tindak lanjut.                                                       |
| Penyewa lupa masa sewa berakhir, tagihan jatuh tempo, atau perubahan status. | Pengingat dan notifikasi perubahan status pada portal.                                            |

---

## 3. Pengguna dan Hak Akses

### 3.1 Aktor Sistem

**A. Pengunjung (belum masuk akun)** dapat melihat informasi kos, kamar, harga, fasilitas, peraturan, dan status ketersediaan kamar; serta mendaftar atau masuk.

**B. Calon penyewa (termasuk mantan penyewa)** dapat:

- Mengisi data identitas, mengunggah dokumen, dan melihat status serta instruksi perbaikan.
- Mengunggah ulang dokumen yang diminta diperbaiki.
- Setelah identitas Disetujui: memilih kamar Tersedia dan periode sewa, menyetujui peraturan, dan mengirim simulasi pembayaran beserta bukti bayar.
- Melihat status pembayaran, riwayat transaksi, bukti transaksi, serta notifikasi portal miliknya.
- Khusus mantan penyewa: tetap dapat melihat (hanya baca) riwayat transaksi, bukti transaksi, status refund, tagihan, dan pengaduan terdahulu, serta membayar tagihan layanan tambahan yang belum lunas; tidak dapat membuat pengajuan refund baru atau pengaduan baru.

**C. Penyewa** dapat:

- Melihat kamar yang disewa dan masa sewanya.
- Melihat riwayat transaksi dan bukti transaksi.
- Melihat tagihan layanan tambahan dan membayarnya (simulasi dengan bukti bayar).
- Mengajukan refund pembayaran sewa sesuai BR-14 dan memantau statusnya.
- Mengajukan pengaduan dan memantau statusnya.
- Melihat peraturan kos, notifikasi perubahan status, dan pengingat.
- Memperpanjang masa sewa.
- Memperbarui dokumen identitas bila diminta admin.

**D. Admin** dapat:

- Mengelola data kamar, tipe, fasilitas, harga bulanan, diskon, dan status kamar.
- Mengelola informasi publik dan peraturan kos.
- Memverifikasi identitas: menyetujui, menolak sementara, atau menolak final.
- Memverifikasi pembayaran (memeriksa bukti bayar) dan mencatat alasan penolakan.
- Membuat sewa manual untuk penghuni di luar alur pembayaran aplikasi.
- Memproses refund, mengelola tagihan layanan tambahan, dan menindaklanjuti pengaduan.
- Melihat dashboard, laporan transaksi, dan riwayat aktivitas penting.
- Mengelola akun pengguna (melihat data, mereset password dengan password sementara, serta menonaktifkan atau mengaktifkan kembali akun yang memenuhi syarat).

### 3.2 Matriks Hak Akses

| Fitur                                                            | Pengunjung | Calon penyewa                                               | Penyewa                            | Admin                    |
| ---------------------------------------------------------------- | ---------- | ----------------------------------------------------------- | ---------------------------------- | ------------------------ |
| Melihat informasi kos dan kamar                                  | Ya         | Ya                                                          | Ya                                 | Ya                       |
| Mengunggah identitas                                             | Tidak      | Ya                                                          | Hanya jika admin meminta pembaruan | Memeriksa                |
| Memilih kamar dan menyewa                                        | Tidak      | Ya, setelah identitas Disetujui                             | Tidak (satu sewa aktif)            | Membuat sewa manual      |
| Simulasi pembayaran dan unggah bukti                             | Tidak      | Ya (sewa awal; dan tagihan belum lunas bagi mantan penyewa) | Ya (perpanjangan dan tagihan)      | Memverifikasi            |
| Melihat transaksi dan bukti pribadi                              | Tidak      | Ya, milik sendiri (hanya baca)                              | Ya                                 | Ya                       |
| Mengajukan refund                                                | Tidak      | Tidak (hanya baca status terdahulu)                         | Ya                                 | Memproses                |
| Mengajukan pengaduan                                             | Tidak      | Tidak (hanya baca riwayat terdahulu)                        | Ya                                 | Menindaklanjuti          |
| Memperpanjang sewa                                               | Tidak      | Tidak                                                       | Ya                                 | Memverifikasi pembayaran |
| Mengelola data kamar dan harga                                   | Tidak      | Tidak                                                       | Tidak                              | Ya                       |
| Mengelola tagihan                                                | Tidak      | Melihat riwayat; membayar jika belum lunas                  | Melihat dan membayar               | Ya                       |
| Mengelola pengguna (lihat, reset password, nonaktifkan/aktifkan) | Tidak      | Tidak                                                       | Tidak                              | Ya                       |

**Prinsip akses:** setiap pengguna hanya boleh melihat data pribadinya sendiri. Seluruh akun Admin memiliki hak penuh yang sama. Seluruh pemeriksaan hak akses dilakukan di sisi server.

---

## 4. Ruang Lingkup MVP

### 4.1 Fitur Wajib

1. Autentikasi, pendaftaran email dan password, reset password oleh admin, dan pengelolaan peran serta status aktif akun.
2. Informasi kos, kamar, fasilitas, harga bulanan, diskon, dan peraturan.
3. Pengisian data identitas dan unggah dokumen.
4. Verifikasi identitas dengan penolakan sementara dan final.
5. Pemilihan kamar kosong dan periode sewa (penyewaan langsung).
6. Persetujuan peraturan kos.
7. Penguncian kamar saat pembayaran sewa dikirim.
8. Simulasi pembayaran penuh dengan unggah bukti bayar, verifikasi admin, dan alasan penolakan.
9. Bukti transaksi otomatis dan riwayat transaksi.
10. Aktivasi penyewa dan pencatatan masa sewa (termasuk fitur buat sewa manual oleh admin).
11. Pengajuan dan pengelolaan refund dengan formulir tujuan pengembalian serta mekanisme pengajuan ulang terbatas.
12. Tagihan layanan tambahan (termasuk status terlambat dan pembatalan oleh admin).
13. Pengaduan dan pemantauan statusnya.
14. Informasi masa sewa dan perpanjangan.
15. Penanganan berakhirnya masa sewa secara otomatis pukul 00:00 WIB.
16. Dashboard admin, notifikasi perubahan status di portal, dan pengingat.
17. Laporan transaksi, aktivitas operasional dasar, dan riwayat audit.
18. Pembatalan mandiri oleh pengguna atas pembayaran miliknya yang masih Menunggu Verifikasi.

### 4.2 Di Luar MVP (Pengembangan Lanjutan)

- Pembayaran real-time dengan QRIS (Bagian 15.1).
- Booking atau pemesanan kamar di muka (Bagian 15.2).
- Pengembalian uang sungguhan secara otomatis.
- Notifikasi otomatis melalui WhatsApp atau email.
- Chatbot yang menjawab pertanyaan berdasarkan informasi resmi kos (Bagian 15.3).
- Kalender ketersediaan kamar dan estimasi tanggal kamar tersedia. Estimasi harus dibedakan dari kepastian ketersediaan.
- Integrasi layanan eksternal untuk verifikasi identitas.
- Otomatisasi penuh perpanjangan sewa dan penagihan.
- Banyak lokasi atau banyak pemilik kos.
- Uang jaminan (_deposit_), denda keterlambatan, pindah kamar, _checkout_ lebih awal, pengusiran penghuni, dan kamar untuk lebih dari satu penghuni.

---

## 5. Aturan Bisnis (Business Requirements)

### BR-01 — Model Pengelolaan Kos

Sistem hanya mengelola satu lokasi kos dan satu pemilik pada MVP. Admin bertanggung jawab atas pengelolaan operasional dan data kos. Akun Admin dibuat melalui _seed_ awal oleh pemilik, dapat berjumlah lebih dari satu, dan seluruhnya memiliki hak penuh.

### BR-02 — Periode Sewa dan Perhitungan Tanggal

- Pilihan periode: bulanan (1 bulan), enam bulan (6 bulan), dan satu tahun (12 bulan). Seluruh periode menggunakan satuan **bulan kalender**.
- Setiap sewa menyimpan **tanggal acuan** dan **bulan akumulasi**. Tanggal akhir selalu dihitung dengan menambahkan total bulan akumulasi ke tanggal acuan menggunakan bulan kalender. Jika tanggal tersebut tidak ada pada bulan tujuan, dipakai hari terakhir bulan itu.
  - **Sewa dari aplikasi:** tanggal acuan = tanggal mulai sewa; bulan akumulasi dimulai dari jumlah bulan sewa awal.
  - **Sewa manual:** tanggal acuan = tanggal akhir yang diisi admin; bulan akumulasi dimulai dari 0.
  - _Contoh:_ sewa aplikasi mulai 31 Januari 2027 untuk 1 bulan berakhir pada 28 Februari 2027. Setelah diperpanjang 1 bulan (akumulasi menjadi 2 bulan), tanggal akhir menjadi 31 Maret 2027 (31 Januari + 2 bulan), bukan 28 Maret.
- Perhitungan masa sewa berbasis hari tanpa jam pada zona waktu tunggal **WIB**:
  - Sewa berstatus Aktif sejak admin menyetujui pembayaran sewa awal (atau sejak admin membuat sewa manual).
  - Tanggal akhir termasuk ke dalam masa sewa, sehingga penyewa tetap Aktif hingga pukul 23:59:59 WIB pada tanggal akhir.

### BR-03 — Harga Kamar dan Pembulatan

- `RentalPrice` menyimpan harga bulanan per tipe kamar, sedangkan `Discount` menyimpan persentase diskon per periode sewa jangka panjang. Nominal harga dan diskon belum ditetapkan (K-01, K-02).
- Rumus perhitungan total sewa:
  $$\text{total sewa} = \text{harga bulanan} \times \text{jumlah bulan} \times (1 - \text{diskon})$$
- Seluruh nominal disimpan sebagai bilangan bulat Rupiah (tanpa _floating-point_). Total sewa dihitung satu kali untuk seluruh periode lalu dibulatkan ke Rupiah terdekat (_round half-up_), bukan dibulatkan per bulan. Rincian harga bulanan, jumlah bulan, dan diskon wajib ditampilkan kepada pengguna sebelum membayar.
- Nominal dikunci pada transaksi saat pembayaran dikirim. Perubahan harga atau diskon oleh admin hanya berlaku untuk transaksi baru; perpanjangan memakai harga dan diskon yang berlaku saat pembayaran perpanjangan dikirim.

### BR-04 — Penyewaan Langsung, Pembayaran Penuh, dan Sewa Manual

- Penyewaan dilakukan seketika pada kamar berstatus Tersedia. Tidak ada reservasi, pemesanan di muka, atau tanggal mulai di masa depan.
- Hanya pengguna dengan identitas Disetujui yang dapat memilih kamar dan membayar sewa awal.
- Pembayaran dilakukan penuh sesuai nilai tagihan. Tidak ada DP melalui alur pembayaran aplikasi.
- Untuk penghuni lama atau kesepakatan DP di luar aplikasi, admin menggunakan fitur **Buat Sewa Manual** (lihat BR-07 dan FR-21).

### BR-05 — Simulasi Pembayaran dan Unggah Bukti

- Pembayaran MVP adalah simulasi yang mewajibkan unggah bukti pembayaran sebagai bahan verifikasi admin. Sistem tidak boleh menyatakan bahwa uang sungguhan telah diterima.
- Pengguna melihat nominal otomatis (tidak dapat diubah), memilih metode simulasi (transfer bank atau dompet digital), melampirkan berkas bukti (JPG, PNG, atau PDF, maksimal 5 MB; isi bebas karena simulasi), lalu menekan "Kirim pembayaran".
- Jenis dan ukuran berkas divalidasi sebelum kamar dikunci. Berkas dikirim bersamaan saat "Kirim pembayaran" ditekan dan hanya disimpan permanen jika transaksi berhasil. Jika transaksi gagal (misalnya kamar sudah diambil atau penyimpanan berkas gagal), berkas dibuang, kamar tidak dikunci, dan tidak ada transaksi yang dicatat.
- Berkas bukti tersimpan per percobaan transaksi, tidak ditimpa, dan dilindungi sebagaimana dokumen identitas (NFR-01).

### BR-06 — Penguncian Kamar dan Batas Transaksi Ganda

- Saat pembayaran sewa awal dikirim, sistem memvalidasi ulang bahwa berkas bukti valid, kamar masih Tersedia, pengguna belum memiliki transaksi sewa awal Menunggu Verifikasi, dan BR-11 terpenuhi. Jika seluruhnya lolos, kamar menjadi Terkunci dan transaksi dicatat dalam satu langkah atomik. Jika gagal, pengguna diberi tahu dan tidak ada transaksi maupun penguncian yang dicatat.
- Satu pengguna maksimal memiliki satu transaksi sewa awal berstatus Menunggu Verifikasi. Pengiriman kedua ditolak sistem dengan pesan yang jelas.
- Kunci berakhir saat admin memutuskan atau pengguna membatalkan: pembayaran disetujui (kamar menjadi Terisi), pembayaran ditolak, atau pembayaran dibatalkan mandiri oleh pengguna (kamar menjadi Tersedia). Efek pembatalan mandiri mengikuti jenis transaksi: pada sewa awal kamar kembali Tersedia; pada tagihan layanan status tagihan kembali Belum Dibayar atau Terlambat sesuai jatuh tempo; pada perpanjangan yang dibatalkan setelah tanggal akhir lewat, sewa langsung menjadi Berakhir.
- Melihat atau memilih kamar tidak mengunci kamar.
- Tidak ada kedaluwarsa otomatis pada MVP. Admin memantau kamar Terkunci beserta lama terkunci pada dashboard berdasarkan target waktu tinjauan (K-03). Jika melewati batas target, dashboard menandai transaksi sebagai **"Terlambat ditinjau"** tanpa _auto-approve_.

### BR-07 — Awal, Akhir Masa Sewa, dan Sewa Manual

- **Sewa dari aplikasi:** masa sewa dimulai pada tanggal admin menyetujui pembayaran sewa awal. Tanggal akhir dihitung menurut BR-02. Tanggal pengiriman pembayaran tidak otomatis menjadi tanggal mulai.
- **Sewa manual (oleh admin):** admin dapat membuat sewa langsung bagi penghuni di luar alur pembayaran aplikasi dengan syarat:
  - Akun pengguna sudah terdaftar dan berstatus identitas **Disetujui**, serta lolos pemeriksaan BR-11.
  - Kamar berstatus **Tersedia** (bukan Terkunci, Terisi, atau Dalam Perawatan).
  - Admin mengisi tanggal mulai (hari ini atau sebelumnya, tidak boleh di masa depan) dan tanggal akhir (tidak boleh sebelum hari ini).
  - Tidak ada transaksi pembayaran yang dibuat. Sewa langsung berstatus Aktif (`tanggal acuan` = tanggal akhir manual, `bulan akumulasi` = 0), kamar menjadi Terisi, peran Penyewa diberikan, sewa ditandai "dibuat manual" pada laporan, dan seluruh aksi tercatat di AuditLog.

### BR-08 — Verifikasi Identitas

- Pengguna wajib mengisi data identitas (termasuk nomor telepon dan nomor identitas) dan mengunggah dokumen yang dipersyaratkan, seperti KTP atau dokumen identitas lain yang diterima admin (K-04).
- Verifikasi bersifat melekat pada akun. Status **Disetujui** disyaratkan hanya untuk memilih kamar, membayar sewa awal, dan pembuatan sewa manual.
- Penyewa aktif tetap diperbolehkan memperpanjang sewa dan membayar tagihan layanan tambahan meskipun identitasnya sedang berstatus Perlu Perbaikan (diminta pembaruan oleh admin), dan transaksi yang sedang berjalan tidak terpengaruh.
- Identitas yang sudah Disetujui tidak perlu diunggah ulang untuk penyewaan berikutnya, kecuali admin meminta pembaruan.
- Peran Penyewa tidak diberikan sebelum identitas Disetujui dan pembayaran sewa awal disetujui (atau sewa manual dibuat).

### BR-09 — Penolakan Sementara Identitas

Admin dapat memberi status Perlu Perbaikan jika dokumen kurang lengkap, tidak jelas, tidak terbaca, atau datanya perlu diperbaiki. Alasan dan instruksi perbaikan wajib dicantumkan. Pengguna mengunggah ulang, lalu admin memverifikasi ulang. Bagi calon penyewa, selama belum Disetujui, pengguna tidak dapat memilih kamar atau membayar sewa awal.

### BR-10 — Penolakan Final Identitas

Admin dapat menolak final jika persyaratan tidak terpenuhi atau tidak dapat diselesaikan melalui perbaikan. Alasan wajib dicatat. Pengguna yang Ditolak Final tidak dapat melanjutkan penyewaan. Kemungkinan pengajuan ulang ditetapkan pada K-04.

### BR-11 — Satu Penyewa, Satu Kamar Aktif

- Satu pengguna hanya boleh memiliki satu sewa aktif.
- Satu nomor identitas tidak boleh digunakan pada dua sewa aktif. Penyewa dianggap sama dengan penghuni.
- Saat verifikasi identitas, sistem hanya **menandai** nomor identitas yang sedang dipakai oleh akun lain yang memiliki sewa aktif.
- Saat pembayaran sewa awal dikirim (atau saat admin membuat sewa manual), sistem melakukan **pemblokiran keras** dengan pesan _"Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin"_. Tidak ada penguncian kamar dan tidak ada transaksi yang dicatat.

### BR-12 — Penolakan Pembayaran dan Percobaan Baru

- Admin memeriksa keterbacaan bukti pembayaran dan kesesuaian nominal dengan tagihan. Alasan penolakan yang sah meliputi: bukti tidak terbaca, nominal tidak sesuai, atau bukti tidak valid. Alasan wajib dicantumkan.
- Penolakan pembayaran sewa awal melepas kunci kamar (kamar menjadi Tersedia). Penolakan pembayaran tidak memengaruhi status identitas.
- Pengguna dapat memulai percobaan baru dari pemilihan kamar selama kamar masih Tersedia. Setiap percobaan adalah transaksi tersendiri beserta bukti bayarnya; transaksi yang ditolak tidak boleh dihapus.
- **Pembatalan mandiri:** selama pembayaran masih Menunggu Verifikasi, pengguna pemilik transaksi dapat membatalkannya. Status transaksi menjadi Dibatalkan (transaksi tidak dihapus) dengan efek yang sama seperti penolakan: sewa awal melepas kunci kamar (kamar menjadi Tersedia), tagihan layanan kembali Belum Dibayar atau Terlambat sesuai jatuh tempo, dan perpanjangan yang dibatalkan setelah tanggal akhir lewat membuat sewa langsung Berakhir. Pembatalan dicatat di AuditLog.

### BR-13 — Bukti Transaksi

Setiap transaksi memiliki bukti otomatis yang memuat sekurang-kurangnya: nomor atau ID transaksi, waktu pencatatan (WIB), jenis transaksi (sewa awal, perpanjangan, tagihan layanan), metode simulasi, keterangan (termasuk kamar dan periode untuk sewa), nominal, status, dan penanda bahwa transaksi merupakan simulasi pada MVP. Bukti dapat dilihat kembali dan diunduh oleh pengguna yang berwenang.

### BR-14 — Refund

- **Cakupan:** pembayaran sewa saja (sewa awal dari aplikasi dan perpanjangan). Tagihan layanan tambahan dan sewa awal yang dibuat manual tidak dapat di-refund melalui aplikasi (perpanjangan atas sewa manual tetap dapat di-refund).
- **Pengaju dan batas waktu:** penyewa dengan peran aktif, paling lambat 24 jam sejak pembayaran **disetujui**, dengan alasan apa pun (jendela 24 jam ini berlaku untuk pengajuan pertama).
- **Formulir:** alasan, jenis metode tujuan (bank atau dompet digital), nomor tujuan, dan nama pemilik rekening.
- **Nominal:** refund penuh sesuai nominal transaksi.
- **Alasan penolakan dan pengajuan ulang:** satu-satunya alasan formal yang membolehkan admin menolak refund adalah **data tujuan tidak valid** (alasan wajib dicatat). Jika ditolak, penyewa boleh mengajukan ulang **satu kali**, paling lambat 24 jam sejak penolakan. Pengajuan ulang dicatat sebagai entri `RefundRequest` baru (tidak menimpa pengajuan yang ditolak).
- **Batas pengajuan:** satu transaksi maksimal memiliki satu pengajuan aktif, satu refund yang disetujui, dan maksimal satu kali pengajuan ulang.
- **Pemrosesan:** admin meninjau dan memutuskan paling lambat 48 jam sejak pengajuan diterima. Jika melewati batas 48 jam, dashboard menandai pengajuan sebagai **"Terlambat ditinjau"** tanpa _auto-approve_.
- **Blokir dua arah dengan perpanjangan:**
  - Selama ada pengajuan refund berstatus Menunggu Tinjauan atau Sedang Ditinjau, penyewa tidak dapat mengajukan perpanjangan sewa.
  - Refund sewa awal tidak dapat diajukan jika sudah ada perpanjangan yang berstatus Disetujui maupun Menunggu Verifikasi atas sewa tersebut.
  - Hanya transaksi perpanjangan terbaru yang dapat di-refund.
- **Efek disetujui, sewa awal:** sewa menjadi Dibatalkan, peran Penyewa dicabut, dan kamar menjadi Tersedia. Jika ada tagihan layanan yang belum lunas, admin membatalkannya secara manual.
- **Efek disetujui, perpanjangan:** hanya perpanjangan tersebut yang dibatalkan; bulan akumulasi dikurangi sehingga tanggal akhir kembali seperti sebelum perpanjangan. Jika tanggal akhir hasil pengurangan ternyata sudah terlewat, sewa langsung menjadi Berakhir dan peran Penyewa dicabut.
- Selama pengajuan Menunggu Tinjauan atau Sedang Ditinjau, sewa tetap aktif.
- Sistem mencatat waktu pengajuan, alasan, tujuan, status, keputusan, alasan keputusan, waktu pemrosesan, dan nominal.
- Pada MVP, refund adalah simulasi pencatatan status, bukan pengembalian uang sungguhan. Nomor tujuan adalah data sensitif (lihat NFR-02).

### BR-15 — Persetujuan Peraturan Kos

Sebelum membayar sewa awal atau perpanjangan, pengguna wajib mencentang persetujuan peraturan kos. Proses tidak dapat dilanjutkan tanpa centang (K-10). Sistem menyimpan waktu persetujuan dan versi peraturan. Penyewa dapat membaca kembali peraturan melalui portal.

### BR-16 — Layanan Tambahan

Layanan tambahan seperti Wi-Fi dapat ditagihkan melalui aplikasi. Sistem mencatat jenis layanan, periode tagihan, nominal, jatuh tempo, dan status pembayaran. Tarif, siklus, dan sifat wajib atau opsional ditetapkan admin (K-05). Tagihan yang belum lunas ketika sewa Berakhir tetap dapat dibayar oleh mantan penyewa. Admin hanya dapat membatalkan tagihan dari status Belum Dibayar atau Terlambat (bukan dari Menunggu Verifikasi) dengan alasan wajib.

### BR-17 — Pengaduan

Penyewa dapat mengajukan pengaduan dan melihat perkembangannya. Admin memperbarui status dan memberi catatan tindak lanjut. Status: Diajukan, Diproses, Selesai. Pengaduan yang sudah Selesai tidak dapat dibuka kembali (_reopen_); jika masalah belum tuntas, penyewa mengajukan pengaduan baru. Catatan ditandai sebagai internal atau terlihat penyewa; hanya yang terlihat penyewa ditampilkan kepadanya.

### BR-18 — Perpanjangan Masa Sewa

- Penyewa dapat memperpanjang kapan saja selama sewa aktif, paling lambat pada **tanggal akhir** sewa (K-08), selama tidak ada transaksi perpanjangan lain yang Menunggu Verifikasi dan tidak ada pengajuan refund yang Menunggu Tinjauan atau Sedang Ditinjau.
- Satu sewa maksimal memiliki satu transaksi perpanjangan berstatus Menunggu Verifikasi. Pengiriman kedua ditolak sistem dengan pesan.
- Penyewa memilih periode sesuai BR-02, menyetujui peraturan, dan mengirim simulasi pembayaran penuh beserta bukti bayar.
- Perpanjangan mengikuti verifikasi pembayaran: tidak ada persetujuan terpisah dan tidak ada pemeriksaan ketersediaan kamar.
- Setelah pembayaran disetujui, bulan akumulasi bertambah dan tanggal akhir diperbarui menurut BR-02. Perpanjangan belum berlaku sebelum pembayaran disetujui.
- **Perpanjangan dekat tanggal akhir:** jika perpanjangan masih berstatus Menunggu Verifikasi ketika tanggal akhir lewat (pukul 00:00 WIB hari berikutnya), sewa tetap berstatus Aktif hingga admin memutuskan. Jika pembayaran ditolak admin, sewa langsung menjadi Berakhir dan peran Penyewa dicabut.

### BR-19 — Berakhirnya Masa Sewa

- Sewa menjadi Berakhir secara otomatis pada pukul **00:00 WIB setelah tanggal akhir** (kecuali ada transaksi perpanjangan yang masih Menunggu Verifikasi sesuai BR-18), dan peran Penyewa dicabut. Tidak ada masa tenggang setelah sewa Berakhir.
- Mantan penyewa tetap dapat mengakses (hanya baca) riwayat transaksi, bukti transaksi, status refund, tagihan, dan pengaduan miliknya, serta membayar tagihan layanan yang belum lunas.
- Kamar tetap berstatus Terisi sampai admin mengubahnya menjadi Tersedia atau Dalam Perawatan.

### BR-20 — Pengingat dan Notifikasi Portal

Sistem menampilkan pengingat masa sewa yang mendekati akhir dan tagihan layanan tambahan yang belum dibayar pada dashboard. Selain itu, setiap perubahan status penting (identitas, pembayaran, refund, pengaduan, dan tagihan baru) membuat entri notifikasi pada portal pengguna. Ambang hari pengingat dan batas keterlambatan ditetapkan pada K-06.

### BR-21 — Riwayat dan Audit

Perubahan penting (verifikasi identitas, keputusan dan pembatalan pembayaran, pemrosesan refund, pembuatan sewa manual, perubahan status kamar dan sewa, perubahan status pengaduan, pembatalan tagihan, reset password oleh admin, penonaktifan/pengaktifan akun, dan perubahan harga) harus memiliki catatan waktu (WIB) dan pelaku pada AuditLog. Riwayat transaksi, bukti bayar, dan pengajuan refund tidak boleh dihapus untuk menyembunyikan data yang gagal atau ditolak.

---

## 6. Alur Utama Sistem

### 6.1 Alur Penyewaan Langsung dan Aktivasi Penyewa

1. Pengunjung membuka halaman informasi kos dan kamar.
2. Pengunjung mendaftar (email dan password, tanpa verifikasi email) atau masuk dan menjadi calon penyewa.
3. Calon penyewa mengisi data identitas dan mengunggah dokumen (status identitas: Menunggu Verifikasi).
4. Admin memverifikasi identitas (Bagian 6.2). Sampai berstatus Disetujui, pengguna tidak dapat memilih kamar atau membayar sewa awal.
5. Setelah identitas Disetujui, pengguna memilih kamar berstatus Tersedia dan periode sewa. Sistem menampilkan rincian harga bulanan, jumlah bulan, diskon, dan total yang telah dibulatkan.
6. Pengguna membaca dan mencentang persetujuan peraturan kos.
7. Pengguna memilih metode simulasi, melampirkan berkas bukti pembayaran (JPG/PNG/PDF, maks. 5 MB), dan menekan "Kirim pembayaran".
8. Dalam satu langkah atomik, sistem memvalidasi berkas bukti, memeriksa ulang bahwa kamar masih Tersedia, memastikan pengguna belum memiliki transaksi sewa awal Menunggu Verifikasi, dan memeriksa BR-11 (blokir keras jika nomor identitas dipakai sewa aktif lain). Jika lolos, sistem menyimpan berkas bukti, mengunci kamar, mencatat transaksi baru (Menunggu Verifikasi), dan menghasilkan bukti transaksi. Jika gagal, berkas dibuang, pengguna diberi tahu, dan tidak ada transaksi maupun penguncian kamar.
9. Admin memeriksa pembayaran dan bukti bayar (Bagian 6.3).
10. Jika disetujui, sistem membuat sewa Aktif (tanggal mulai = tanggal persetujuan, tanggal acuan = tanggal mulai, bulan akumulasi = periode sewa, tanggal akhir menurut BR-02), mengubah kamar menjadi Terisi, dan memberikan peran Penyewa.
11. Jika ditolak, admin mencatat alasan yang sah, kamar kembali Tersedia, dan pengguna dapat mengulang dari langkah 5 selama kamar masih Tersedia.

### 6.2 Alur Verifikasi Identitas

1. Admin membuka daftar identitas yang menunggu verifikasi.
2. Admin memeriksa kelengkapan dan keterbacaan dokumen, serta memperhatikan penanda nomor identitas yang sedang dipakai sewa aktif lain (BR-11).
3. Admin memilih hasil: **Disetujui**, **Perlu Perbaikan** (penolakan sementara), atau **Ditolak Final**.
4. Untuk Perlu Perbaikan, admin mengisi alasan dan instruksi perbaikan. Untuk Ditolak Final, admin mengisi alasan.
5. Pengguna menerima notifikasi portal, melihat status, dan jika perlu mengunggah dokumen pengganti. Sistem menyimpan riwayat unggahan.
6. Admin memeriksa ulang sampai identitas Disetujui atau Ditolak Final.

Penolakan sementara tidak memberikan peran Penyewa dan tidak memengaruhi sewa aktif maupun transaksi yang sedang berjalan.

### 6.3 Alur Verifikasi Pembayaran dan Percobaan Baru

1. Admin membuka antrean pembayaran yang menunggu verifikasi, termasuk kamar Terkunci, lama menunggunya, dan penanda "Terlambat ditinjau" bila melewati K-03.
2. Admin memeriksa catatan pembayaran serta berkas bukti pembayaran (keterbacaan dan kesesuaian nominal).
3. Jika disetujui, status transaksi menjadi Disetujui dan sistem menjalankan aktivasi (sewa awal), pembaruan bulan akumulasi dan tanggal akhir (perpanjangan), atau pelunasan tagihan (layanan tambahan).
4. Jika ditolak, admin wajib mencatat alasan yang sah (bukti tidak terbaca, nominal tidak sesuai, atau bukti tidak valid). Untuk sewa awal, kamar kembali Tersedia. Untuk perpanjangan yang melewati tanggal akhir, sewa langsung menjadi Berakhir. Untuk tagihan, status kembali ke Belum Dibayar atau Terlambat sesuai jatuh tempo.
5. Pengguna menerima notifikasi portal dan dapat melakukan percobaan baru sebagai transaksi baru. Transaksi lama beserta bukti bayarnya tetap tersimpan.

### 6.4 Alur Refund

1. Penyewa membuka transaksi pembayaran sewa (sewa awal aplikasi atau perpanjangan terbaru) yang masih dalam jendela 24 jam sejak disetujui, atau mengajukan ulang dalam 24 jam sejak penolakan sebelumnya.
2. Sistem memeriksa jendela waktu, jenis transaksi, batas pengajuan ulang (maks. 1 kali), tidak adanya refund aktif/disetujui, dan untuk sewa awal memastikan tidak ada perpanjangan Disetujui maupun Menunggu Verifikasi.
3. Penyewa mengisi alasan, jenis metode tujuan, nomor tujuan, dan nama pemilik rekening, lalu mengirim. Sistem membuat entri `RefundRequest` baru berstatus Menunggu Tinjauan dan mencatat waktu penerimaan.
4. Admin meninjau (status Sedang Ditinjau) dan memutuskan paling lambat 48 jam sejak pengajuan diterima.
5. Jika Disetujui: refund atas sewa awal membuat sewa Dibatalkan, peran Penyewa dicabut, dan kamar Tersedia; refund atas perpanjangan mengurangi bulan akumulasi (jika tanggal akhir baru sudah lewat, sewa langsung Berakhir). Jika Ditolak: hanya atas alasan data tujuan tidak valid (alasan wajib dicatat), dan penyewa dapat mengajukan ulang satu kali dalam 24 jam.
6. Admin menandai Selesai setelah pencatatan simulasi pengembalian selesai. Pengguna menerima notifikasi portal pada setiap perubahan status.

### 6.5 Alur Perpanjangan

1. Penyewa dengan sewa aktif (paling lambat di tanggal akhir, tanpa perpanjangan Menunggu Verifikasi, dan tanpa refund Menunggu Tinjauan/Sedang Ditinjau) memilih periode perpanjangan dan menyetujui peraturan.
2. Penyewa melihat rincian harga terkini, memilih metode simulasi, melampirkan bukti bayar, dan menekan "Kirim pembayaran". Sistem mencatat transaksi dan bukti.
3. Admin memverifikasi pembayaran dan bukti bayar.
4. Jika disetujui, bulan akumulasi bertambah dan tanggal akhir diperbarui menurut BR-02. Jika ditolak, sewa berjalan tanpa perubahan (atau langsung Berakhir jika tanggal akhir sudah terlewat) dan penyewa dapat mencoba lagi selama masih Aktif.

### 6.6 Alur Pengaduan

1. Penyewa mengisi formulir pengaduan. Status: Diajukan.
2. Admin memeriksa dan mengubah status menjadi Diproses, lalu menambahkan catatan tindak lanjut.
3. Setelah selesai, admin mengubah status menjadi Selesai (tidak dapat dibuka kembali).
4. Penyewa menerima notifikasi portal dan melihat status serta catatan yang ditandai terlihat penyewa.

### 6.7 Alur Tagihan Layanan Tambahan

1. Admin membuat tagihan: jenis layanan, periode, nominal, jatuh tempo. Status: Belum Dibayar (pengguna menerima notifikasi portal). Jika melewati jatuh tempo, sistem mengubah status menjadi Terlambat.
2. Penyewa (atau mantan penyewa untuk tagihan belum lunas) melihat tagihan, melampirkan bukti bayar, dan mengirim simulasi pembayaran. Status menjadi Menunggu Verifikasi.
3. Sistem mencatat transaksi dan bukti. Admin memverifikasi.
4. Jika disetujui, status tagihan menjadi Lunas. Jika ditolak, status kembali ke Belum Dibayar atau Terlambat sesuai jatuh tempo. Admin dapat membatalkan tagihan hanya dari status Belum Dibayar atau Terlambat dengan alasan wajib.

### 6.8 Alur Berakhirnya Masa Sewa

1. Pada pukul 00:00 WIB setelah tanggal akhir (jika tidak ada perpanjangan Menunggu Verifikasi), sistem mengubah status sewa menjadi Berakhir dan mencabut peran Penyewa.
2. Kamar tetap Terisi dan muncul pada dashboard sebagai kamar yang menunggu tindakan admin.
3. Admin mengubah kamar menjadi Tersedia atau Dalam Perawatan.

### 6.9 Alur Pembuatan Sewa Manual (Penghuni di Luar Aplikasi)

1. Penghuni lama (atau pengguna dengan kesepakatan DP di luar aplikasi) mendaftar akun, melengkapi identitas, dan identitasnya disetujui admin.
2. Admin membuka menu Buat Sewa Manual, memilih akun tersebut dan kamar berstatus Tersedia, lalu mengisi tanggal mulai (hari ini atau sebelumnya) dan tanggal akhir (tidak sebelum hari ini).
3. Sistem memvalidasi status identitas (Disetujui), BR-11, ketersediaan kamar, dan rentang tanggal.
4. Dalam satu langkah atomik, sistem membuat sewa Aktif (`tanggal acuan` = tanggal akhir manual, `bulan akumulasi` = 0, ditandai "dibuat manual"), mengubah kamar menjadi Terisi, memberikan peran Penyewa, dan mencatatnya di AuditLog.

---

## 7. Status dan Transisi Data

Status berikut menjadi dasar SRS dan desain basis data. Status identitas, kamar, sewa, pembayaran, dan refund dipisahkan. Penolakan pembayaran tidak mengubah status identitas, dan penolakan sementara identitas tidak memengaruhi sewa aktif.

### 7.1 Daftar Status

| Objek                         | Status                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------ |
| Identitas (melekat pada akun) | Belum Diunggah, Menunggu Verifikasi, Perlu Perbaikan, Disetujui, Ditolak Final |
| Kamar                         | Tersedia, Terkunci, Terisi, Dalam Perawatan                                    |
| Sewa                          | Aktif, Berakhir, Dibatalkan                                                    |
| Pembayaran (MVP)              | Menunggu Verifikasi, Disetujui, Ditolak, Dibatalkan                            |
| Refund                        | Menunggu Tinjauan, Sedang Ditinjau, Disetujui, Ditolak, Selesai                |
| Tagihan                       | Belum Dibayar, Menunggu Verifikasi, Lunas, Terlambat, Dibatalkan               |
| Pengaduan                     | Diajukan, Diproses, Selesai                                                    |
| Akun Pengguna                 | Aktif, Nonaktif                                                                |

Perlu Perbaikan menunjukkan penolakan sementara, bukan permanen. Pada refund MVP, Selesai berarti proses simulasi dan pencatatan telah selesai, bukan bukti pengembalian uang sungguhan. Sewa belum ada sebelum pembayaran sewa awal disetujui atau dibuat manual oleh admin.

### 7.2 Tabel Transisi

**Identitas**

| Dari                | Ke                  | Pelaku   | Syarat                          |
| ------------------- | ------------------- | -------- | ------------------------------- |
| Belum Diunggah      | Menunggu Verifikasi | Pengguna | Data dan dokumen terkirim       |
| Menunggu Verifikasi | Disetujui           | Admin    | Dokumen memenuhi syarat         |
| Menunggu Verifikasi | Perlu Perbaikan     | Admin    | Alasan dan instruksi wajib      |
| Menunggu Verifikasi | Ditolak Final       | Admin    | Alasan wajib                    |
| Perlu Perbaikan     | Menunggu Verifikasi | Pengguna | Dokumen diunggah ulang          |
| Disetujui           | Perlu Perbaikan     | Admin    | Pembaruan diminta, alasan wajib |

**Kamar**

| Dari            | Ke                            | Pelaku | Syarat                                                  |
| --------------- | ----------------------------- | ------ | ------------------------------------------------------- |
| Tersedia        | Terkunci                      | Sistem | Pembayaran sewa awal dikirim dan seluruh validasi lolos |
| Terkunci        | Terisi                        | Sistem | Admin menyetujui pembayaran                             |
| Terkunci        | Tersedia                      | Sistem | Admin menolak pembayaran                                |
| Terkunci | Tersedia | Sistem | Pengguna membatalkan pembayaran sewa awal yang masih Menunggu Verifikasi |
| Tersedia        | Terisi                        | Sistem | Admin membuat sewa manual                               |
| Tersedia        | Dalam Perawatan               | Admin  | Kamar tidak terkunci                                    |
| Dalam Perawatan | Tersedia                      | Admin  | Kamar siap disewa                                       |
| Terisi          | Tersedia                      | Sistem | Refund sewa awal disetujui                              |
| Terisi          | Tersedia atau Dalam Perawatan | Admin  | Sewa sudah Berakhir                                     |

Status Terkunci hanya diubah oleh sistem. Kamar dengan sewa Aktif tidak dapat diubah manual.

**Sewa**

| Dari        | Ke         | Pelaku | Syarat                                                                                                                                                                                                          |
| ----------- | ---------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (belum ada) | Aktif      | Sistem | Pembayaran sewa awal disetujui                                                                                                                                                                                  |
| (belum ada) | Aktif      | Admin  | Sewa manual dibuat dan validasi lolos                                                                                                                                                                           |
| Aktif       | Berakhir   | Sistem | Pukul 00:00 WIB setelah tanggal akhir (tanpa perpanjangan Menunggu Verifikasi); atau perpanjangan lewat tanggal akhir ditolak atau dibatalkan pengguna; atau refund perpanjangan mengembalikan tanggal akhir ke tanggal yang sudah lewat |
| Aktif       | Dibatalkan | Sistem | Refund sewa awal disetujui                                                                                                                                                                                      |

**Pembayaran dan Refund**

| Objek      | Dari                                   | Ke                  | Pelaku | Syarat                                                                                             |
| ---------- | -------------------------------------- | ------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| Pembayaran | (baru)                                 | Menunggu Verifikasi | Sistem | Simulasi dan bukti bayar dikirim dan lolos validasi                                                |
| Pembayaran | Menunggu Verifikasi                    | Disetujui           | Admin  | Bukti terbaca dan nominal sesuai                                                                   |
| Pembayaran | Menunggu Verifikasi                    | Ditolak             | Admin  | Alasan sah wajib                                                                                   |
| Pembayaran | Menunggu Verifikasi | Dibatalkan | Pengguna | Hanya saat Menunggu Verifikasi; transaksi tidak dihapus |
| Refund     | (baru)                                 | Menunggu Tinjauan   | Sistem | Lolos validasi jendela 24 jam (pertama) atau 24 jam sejak penolakan (pengajuan ulang maks. 1 kali) |
| Refund     | Menunggu Tinjauan                      | Sedang Ditinjau     | Admin  | Mulai ditinjau                                                                                     |
| Refund     | Menunggu Tinjauan atau Sedang Ditinjau | Disetujui           | Admin  | Target maksimal 48 jam sejak diterima                                                              |
| Refund     | Menunggu Tinjauan atau Sedang Ditinjau | Ditolak             | Admin  | Hanya karena data tujuan tidak valid, alasan wajib                                                 |
| Refund     | Disetujui                              | Selesai             | Admin  | Pencatatan simulasi selesai                                                                        |

**Tagihan Layanan Tambahan**

| Dari                         | Ke                  | Pelaku                   | Syarat                                                        |
| ---------------------------- | ------------------- | ------------------------ | ------------------------------------------------------------- |
| (baru)                       | Belum Dibayar       | Admin                    | Tagihan dibuat                                                |
| Belum Dibayar                | Terlambat           | Sistem                   | Melewati tanggal jatuh tempo                                  |
| Belum Dibayar                | Menunggu Verifikasi | Penyewa / mantan penyewa | Simulasi pembayaran dan bukti bayar dikirim                   |
| Terlambat                    | Menunggu Verifikasi | Penyewa / mantan penyewa | Simulasi pembayaran dan bukti bayar dikirim                   |
| Menunggu Verifikasi          | Lunas               | Admin                    | Pembayaran disetujui                                          |
| Menunggu Verifikasi          | Belum Dibayar       | Admin                    | Pembayaran ditolak (alasan wajib) dan belum lewat jatuh tempo |
| Menunggu Verifikasi          | Terlambat           | Admin                    | Pembayaran ditolak (alasan wajib) dan sudah lewat jatuh tempo |
| Menunggu Verifikasi | Belum Dibayar atau Terlambat | Penyewa / mantan penyewa | Pembayaran dibatalkan mandiri; status mengikuti jatuh tempo |
| Belum Dibayar atau Terlambat | Dibatalkan          | Admin                    | Alasan wajib (tidak diizinkan dari Menunggu Verifikasi)       |

**Pengaduan**

| Dari     | Ke       | Pelaku  | Syarat                                          |
| -------- | -------- | ------- | ----------------------------------------------- |
| (baru)   | Diajukan | Penyewa | Formulir pengaduan dikirim                      |
| Diajukan | Diproses | Admin   | Mulai ditindaklanjuti                           |
| Diproses | Selesai  | Admin   | Penanganan selesai (tidak dapat dibuka kembali) |

**Akun Pengguna**

| Dari     | Ke       | Pelaku | Syarat                                                                                                    |
| -------- | -------- | ------ | --------------------------------------------------------------------------------------------------------- |
| Aktif    | Nonaktif | Admin  | Tidak ada sewa Aktif, tidak ada transaksi Menunggu Verifikasi, dan tidak ada refund belum Selesai/Ditolak |
| Nonaktif | Aktif    | Admin  | Diaktifkan kembali oleh admin                                                                             |

Status akhir tidak dihapus. Setiap perubahan tercatat pada AuditLog.

---

## 8. Persyaratan Fungsional (Functional Requirements)

| ID    | Persyaratan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Aturan terkait             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| FR-01 | **Autentikasi, peran, dan pengelolaan akun.** Pendaftaran dengan email dan password (tanpa verifikasi email) serta login. Sistem membedakan Admin (dibuat via _seed_ awal, boleh lebih dari satu, hak penuh), Penyewa, dan calon penyewa. Peran Penyewa diberikan saat pembayaran sewa awal disetujui atau sewa manual dibuat, dan dicabut saat sewa Berakhir atau Dibatalkan. **Lupa password:** admin mereset password dengan password sementara acak yang tampil sekali; pengguna wajib menggantinya saat login pertama sebelum mengakses fitur lain; AuditLog mencatat pelaku dan waktu tanpa menyimpan password; pemulihan admin tunggal dilakukan pemilik via server/_seed_. **Penonaktifan akun:** admin dapat menonaktifkan akun (jika tidak ada sewa aktif, transaksi Menunggu Verifikasi, dan refund belum Selesai/Ditolak) serta mengaktifkannya kembali. | BR-01, BR-08, BR-19, BR-21 |
| FR-02 | **Informasi kos dan kamar.** Menampilkan informasi kos, daftar kamar, foto, fasilitas, tipe, harga bulanan, diskon, periode sewa, aturan, dan status ketersediaan. Hanya kamar Tersedia yang dapat disewa.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | BR-03, BR-04               |
| FR-03 | **Pengelolaan kamar.** Admin menambah dan mengubah kamar, tipe, harga bulanan, diskon persen per periode, serta status (Tersedia, Dalam Perawatan, dan Terisi menurut tabel transisi). Status Terkunci hanya diatur sistem. Perubahan harga dan status tercatat.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | BR-03, BR-06, BR-21        |
| FR-04 | **Data identitas dan dokumen.** Formulir identitas dan unggah dokumen. Dokumen hanya dapat dilihat pengguna yang berwenang. Riwayat unggahan tersimpan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | BR-08                      |
| FR-05 | **Verifikasi identitas.** Admin menyetujui, meminta perbaikan, atau menolak final. Sistem menyimpan status, alasan, waktu, dan riwayat, serta menandai nomor identitas yang sedang dipakai sewa aktif lain.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | BR-08 s.d. BR-11           |
| FR-06 | **Pemilihan kamar dan periode.** Hanya untuk identitas Disetujui dan pengguna tanpa sewa aktif. Hanya kamar Tersedia. Menampilkan rincian harga bulanan, jumlah bulan, diskon, dan total bulat Rupiah.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | BR-03, BR-04, BR-11        |
| FR-07 | **Persetujuan peraturan.** Wajib sebelum pembayaran sewa awal dan perpanjangan. Menyimpan waktu dan versi peraturan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | BR-15                      |
| FR-08 | **Simulasi pembayaran sewa, unggah bukti, dan penguncian kamar.** Memilih metode simulasi dan melampirkan bukti bayar (JPG/PNG/PDF, maks. 5 MB) yang dikirim bersamaan saat "Kirim pembayaran". Validasi berkas, batas transaksi ganda, ketersediaan kamar, dan pemblokiran keras BR-11, diikuti simpan berkas, penguncian kamar, pencatatan transaksi, dan bukti otomatis dalam satu langkah atomik. Jika gagal, berkas dibuang dan tidak ada transaksi maupun kunci. Penanda simulasi ditampilkan.                                                                                                                                                                                                                                                                                                                                                                 | BR-05, BR-06, BR-11        |
| FR-09 | **Verifikasi pembayaran.** Admin memeriksa bukti bayar, lalu menyetujui atau menolak dengan alasan sah yang wajib diisi. Keputusan menetapkan atau melepas kamar. Transaksi lama dan bukti bayarnya tidak ditimpa.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | BR-05, BR-12               |
| FR-10 | **Bukti transaksi dan riwayat.** Bukti otomatis, tampilan riwayat (tetap dapat dibaca mantan penyewa), dan fasilitas lihat atau unduh oleh pengguna berwenang.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | BR-13, BR-19               |
| FR-11 | **Aktivasi penyewa.** Saat pembayaran sewa awal disetujui, sistem membuat sewa Aktif (mencatat tanggal mulai, tanggal acuan, bulan akumulasi, dan tanggal akhir), mengubah kamar menjadi Terisi, dan memberikan peran Penyewa dalam satu langkah.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | BR-02, BR-07               |
| FR-12 | **Pengajuan refund.** Validasi jendela 24 jam sejak disetujui (pengajuan pertama) atau 24 jam sejak penolakan (pengajuan ulang maks. 1 kali), jenis transaksi sewa (bukan sewa manual), tidak adanya refund aktif/disetujui, dan untuk sewa awal tidak ada perpanjangan Disetujui/Menunggu Verifikasi. Formulir alasan dan tujuan. Pengajuan ulang membuat entri baru.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | BR-14                      |
| FR-13 | **Pemrosesan refund.** Antrean admin dengan batas 48 jam dan penanda "Terlambat ditinjau" bila lewat batas (tanpa _auto-approve_). Penolakan hanya karena data tujuan tidak valid. Keputusan memicu efek sesuai BR-14. Status terlihat oleh pengguna. Nomor tujuan ditampilkan sebagian.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | BR-14                      |
| FR-14 | **Tagihan layanan tambahan.** Admin membuat, mengelola, dan membatalkan tagihan (dari Belum Dibayar/Terlambat). Sistem mengubah status menjadi Terlambat saat lewat jatuh tempo. Penyewa dan mantan penyewa melihat, membayar (simulasi + bukti bayar), dan melihat status verifikasi.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | BR-16, BR-19               |
| FR-15 | **Pengaduan.** Penyewa membuat pengaduan dan melihat status (mantan penyewa hanya baca). Admin mengubah status hingga Selesai (tanpa _reopen_) dan memberi catatan dengan penanda internal atau terlihat penyewa.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | BR-17, BR-19               |
| FR-16 | **Perpanjangan.** Pilih periode (paling lambat di tanggal akhir, tanpa perpanjangan Menunggu Verifikasi, dan tanpa refund Menunggu Tinjauan/Sedang Ditinjau), setujui peraturan, unggah bukti, dan kirim bayar simulasi. Nominal memakai harga terkini. Setelah disetujui, bulan akumulasi dan tanggal akhir bertambah menurut BR-02. Jika masih Menunggu Verifikasi saat tanggal akhir lewat, sewa tetap Aktif hingga diputuskan.                                                                                                                                                                                                                                                                                                                                                                                                                                   | BR-02, BR-03, BR-08, BR-18 |
| FR-17 | **Berakhirnya masa sewa.** Pada pukul 00:00 WIB setelah tanggal akhir (tanpa perpanjangan Menunggu Verifikasi), status sewa berubah menjadi Berakhir dan peran dicabut. Kamar tetap Terisi sampai admin mengubahnya.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | BR-02, BR-19               |
| FR-18 | **Pengingat dan notifikasi portal.** Menampilkan pengingat masa sewa mendekati akhir dan tagihan belum dibayar, serta membuat entri notifikasi portal pada setiap perubahan status penting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | BR-20                      |
| FR-19 | **Dashboard admin.** Menampilkan informasi operasional pada Bagian 11.1, termasuk penanda "Terlambat ditinjau".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | BR-06, BR-14               |
| FR-20 | **Laporan dan audit.** Laporan transaksi (termasuk penanda "dibuat manual" untuk sewa manual) dan riwayat tindakan penting. Transaksi ditolak tetap tersimpan. Akses khusus Admin.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | BR-07, BR-21               |
| FR-21 | **Buat sewa manual.** Admin membuat sewa langsung bagi akun beridentitas Disetujui pada kamar Tersedia dengan tanggal mulai (hari ini/sebelumnya) dan tanggal akhir (tidak sebelum hari ini). Lolos validasi BR-11, tanpa pembayaran, langsung mengaktifkan sewa (`tanggal acuan` = tanggal akhir manual, `bulan akumulasi` = 0), kamar Terisi, peran Penyewa, dan tercatat di AuditLog.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | BR-02, BR-04, BR-07, BR-11 |

---

## 9. Persyaratan Nonfungsional

**NFR-01 — Keamanan.** Password disimpan dengan hashing yang sesuai. Autentikasi, otorisasi, dan validasi input dilakukan di sisi server. Pengguna tidak boleh mengakses data pengguna lain dengan mengubah URL atau ID. Dokumen identitas, berkas bukti pembayaran, dan bukti transaksi dilindungi dari akses publik. Endpoint dilindungi dari akses tanpa izin dan serangan umum aplikasi web.

**NFR-02 — Privasi.** Data identitas hanya digunakan untuk penyewaan dan verifikasi. Dokumen identitas tidak dikirim ke layanan eksternal tanpa dasar dan pengamanan yang sesuai. Nomor tujuan refund adalah data sensitif: hanya dapat diakses pemilik data dan admin, ditampilkan sebagian pada riwayat, dan tidak ditulis pada log teknis.

**NFR-03 — Integritas Data.** Dua pengguna yang membayar kamar yang sama pada saat bersamaan tidak boleh sama-sama berhasil mengunci kamar. Satu kamar paling banyak memiliki satu sewa Aktif. Setiap transaksi memiliki ID unik dan percobaan baru tidak menimpa transaksi lama. Aktivasi sewa, pembuatan sewa manual, dan perubahan status kamar bersifat atomik. Seluruh nominal Rupiah disimpan sebagai bilangan bulat tanpa _floating-point_.

**NFR-04 — Kegunaan.** Antarmuka mudah dipahami. Pesan kesalahan menjelaskan masalah dan tindakan yang dapat dilakukan pengguna.

**NFR-05 — Responsivitas.** Aplikasi dapat digunakan melalui desktop dan perangkat seluler dengan tata letak yang menyesuaikan.

**NFR-06 — Penanganan Kesalahan.** Kegagalan menyimpan berkas bukti bayar, menyimpan transaksi, atau mengunci kamar tidak boleh menghasilkan status sukses palsu, tidak boleh meninggalkan kunci kamar, dan harus membuang berkas yang gagal dikaitkan dengan transaksi.

**NFR-07 — Auditabilitas.** Waktu (WIB) dan pelaku perubahan status penting dicatat: verifikasi identitas, keputusan pembayaran, refund, pembuatan sewa manual, status kamar dan sewa, pengaduan, pembatalan tagihan, reset password, dan status aktif akun.

**NFR-08 — Pemeliharaan.** Struktur aplikasi memisahkan logika bisnis, pengelolaan data, autentikasi, dan antarmuka agar mudah diuji dan dikembangkan.

**NFR-09 — Kejelasan Simulasi.** Seluruh fitur pembayaran dan refund pada MVP menampilkan keterangan bahwa prosesnya simulasi.

---

## 10. Rancangan Data Tingkat Produk

Gambaran entitas utama, bukan desain skema final.

| Entitas            | Fungsi                                                                                                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User               | Akun (email, hash password), peran, status akun (Aktif/Nonaktif), dan penanda wajib ganti password.                                                                                                                                                       |
| TenantProfile      | Profil penyewa dan informasi kontak.                                                                                                                                                                                                                      |
| IdentityDocument   | Dokumen identitas yang melekat pada User, status verifikasi, dan riwayat unggah ulang.                                                                                                                                                                    |
| RoomType           | Kategori kamar dan karakteristiknya.                                                                                                                                                                                                                      |
| Room               | Data kamar, tipe, dan status (Tersedia, Terkunci, Terisi, Dalam Perawatan).                                                                                                                                                                               |
| RentalPrice        | Harga bulanan (bilangan bulat Rupiah) berdasarkan tipe kamar.                                                                                                                                                                                             |
| Discount           | Aturan persentase diskon berdasarkan periode sewa jangka panjang.                                                                                                                                                                                         |
| Lease              | Sewa yang aktif/berakhir/dibatalkan: pengguna, kamar, tanggal mulai, tanggal acuan, bulan akumulasi, tanggal akhir, penanda `dibuat manual`, dan status.                                                                                                  |
| LeaseRenewal       | Perpanjangan atas sebuah Lease, jumlah bulan tambahan, dan transaksi pembayarannya.                                                                                                                                                                       |
| HouseRule          | Isi dan versi peraturan kos.                                                                                                                                                                                                                              |
| RuleAcknowledgment | Bukti persetujuan peraturan: pengguna, versi, waktu (WIB).                                                                                                                                                                                                |
| PaymentTransaction | Setiap percobaan pembayaran: jenis (sewa awal, perpanjangan, tagihan layanan), metode simulasi, referensi berkas bukti bayar, nominal bulat Rupiah yang dikunci, waktu, status, alasan penolakan, dan (untuk sewa awal) kamar serta periode yang dipilih. |
| TransactionReceipt | Bukti transaksi otomatis.                                                                                                                                                                                                                                 |
| RefundRequest      | Pengajuan refund: transaksi asal, alasan, tujuan pengembalian, status, keputusan, alasan keputusan, penanda pengajuan ulang, dan waktu.                                                                                                                   |
| AdditionalService  | Layanan tambahan seperti Wi-Fi.                                                                                                                                                                                                                           |
| ServiceBill        | Tagihan layanan tambahan, jatuh tempo, status, dan alasan pembatalan (jika dibatalkan).                                                                                                                                                                   |
| Complaint          | Pengaduan, status, dan catatan tindak lanjut (internal atau terlihat penyewa).                                                                                                                                                                            |
| Notification       | Pengingat masa sewa/tagihan serta notifikasi perubahan status pada portal pengguna.                                                                                                                                                                       |
| AuditLog           | Riwayat tindakan penting beserta pelaku dan waktu (WIB).                                                                                                                                                                                                  |

### 10.1 Aturan Relasi Data

1. Satu kamar dapat memiliki banyak sewa pada waktu berbeda, tetapi paling banyak satu sewa Aktif.
2. Satu kamar hanya dapat memiliki satu transaksi sewa awal berstatus Menunggu Verifikasi pada satu waktu.
3. Satu pengguna paling banyak memiliki satu transaksi sewa awal Menunggu Verifikasi, dan satu sewa paling banyak memiliki satu transaksi perpanjangan Menunggu Verifikasi.
4. Transaksi sewa awal mencatat pengguna, kamar, periode, nominal terkunci, dan bukti bayar. Sewa dari aplikasi dibuat dari transaksi yang disetujui; sewa manual dibuat langsung tanpa transaksi.
5. Satu pengguna paling banyak memiliki satu sewa Aktif, dan satu nomor identitas tidak dipakai pada dua sewa Aktif.
6. Setiap percobaan pembayaran memiliki catatan, berkas bukti bayar, dan bukti transaksi tersendiri.
7. Dokumen identitas melekat pada pengguna dan dapat memiliki riwayat unggah ulang.
8. Pengajuan refund merujuk satu transaksi pembayaran sewa; satu transaksi paling banyak memiliki satu refund aktif, satu refund yang disetujui, dan maksimal satu kali pengajuan ulang (entri baru).
9. Perpanjangan merujuk sewa dan transaksi pembayarannya.
10. Setiap keputusan penting dapat ditelusuri melalui AuditLog.

---

## 11. Dashboard dan Laporan

### 11.1 Dashboard Admin

Dashboard membantu admin menentukan pekerjaan yang perlu ditangani lebih dulu:

- Ringkasan kamar: Tersedia, Terkunci (beserta lama terkunci), Terisi, Dalam Perawatan.
- Jumlah penyewa aktif.
- Identitas yang menunggu verifikasi atau perbaikan.
- Pembayaran yang menunggu verifikasi, dibandingkan dengan target waktu tinjauan (K-03), dengan penanda **"Terlambat ditinjau"** bila melewati batas.
- Refund yang Menunggu Tinjauan atau Sedang Ditinjau, dengan penanda **"Terlambat ditinjau"** bila melewati batas 48 jam.
- Tagihan belum dibayar dan terlambat.
- Pengaduan yang belum selesai.
- Masa sewa mendekati akhir, dan kamar dari sewa Berakhir yang menunggu tindakan admin.
- Ringkasan transaksi berdasarkan periode.

### 11.2 Portal Pengguna

- **Calon penyewa (termasuk mantan penyewa):** status identitas dan instruksi perbaikan, status pembayaran, riwayat transaksi dan bukti (hanya baca), riwayat status refund dan pengaduan terdahulu (hanya baca), pembayaran tagihan layanan yang belum lunas, serta notifikasi perubahan status.
- **Penyewa:** informasi kamar dan masa sewa, riwayat transaksi dan bukti, status refund, tagihan layanan tambahan, pengaduan dan perkembangannya, peraturan kos, pengajuan perpanjangan, notifikasi perubahan status, serta pengingat masa sewa dan tagihan.

### 11.3 Laporan

Rekap transaksi per periode; rekap pembayaran disetujui dan ditolak; rekap refund; rekap tagihan layanan tambahan; rekap sewa dan masa sewa (membedakan sewa dari aplikasi dan sewa yang ditandai "dibuat manual"); rekap pengaduan. Format ekspor dan filter ditentukan pada K-14.

---

## 12. Risiko dan Mitigasi

| Risiko                                                                                | Dampak                                                              | Mitigasi                                                                                                                                                           |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dua pengguna membayar kamar yang sama bersamaan                                       | Sewa ganda                                                          | Validasi ulang dan penguncian atomik saat pembayaran dikirim (BR-06, NFR-03).                                                                                      |
| Kamar terkunci terlalu lama                                                           | Kamar tidak dapat disewa pengguna lain                              | Target waktu tinjauan (K-03), dashboard menampilkan lama terkunci dan penanda "Terlambat ditinjau", admin dapat melepas kunci dengan menolak pembayaran beralasan. |
| Berkas bukti bayar gagal disimpan atau menumpuk sebagai berkas yatim (_orphan files_) | Konsumsi penyimpanan tidak perlu atau transaksi tanpa bukti         | Berkas dikirim bersamaan dengan pengiriman pembayaran, divalidasi sebelum kunci kamar, dan dibuang bila transaksi gagal (BR-05, NFR-06).                           |
| Nomor identitas yang sama dipakai pada beberapa sewa aktif                            | Satu orang menguasai beberapa kamar atau data tidak valid           | Penandaan saat verifikasi identitas dan pemblokiran keras saat pembayaran dikirim atau sewa manual dibuat (BR-11).                                                 |
| Dokumen tidak jelas atau tidak lengkap                                                | Verifikasi identitas terhambat                                      | Penolakan sementara, alasan spesifik, dan unggah ulang.                                                                                                            |
| Pembayaran ditolak tanpa penjelasan                                                   | Pengguna tidak tahu cara memperbaiki                                | Alasan penolakan sah wajib diisi dan percobaan baru dari pemilihan kamar.                                                                                          |
| Riwayat transaksi atau refund hilang                                                  | Sulit audit dan rekonsiliasi                                        | Setiap percobaan dan pengajuan ulang disimpan sebagai entri terpisah dan tidak ditimpa.                                                                            |
| Refund terlambat diproses                                                             | Kepercayaan pengguna menurun                                        | Catat waktu penerimaan, tampilkan antrean, batas 48 jam, dan penanda "Terlambat ditinjau" pada dashboard.                                                          |
| Penolakan refund akibat salah ketik terjadi setelah jendela 24 jam lewat              | Penyewa kehilangan hak refund hanya karena salah ketik              | Pengajuan ulang 1 kali dalam 24 jam sejak penolakan (BR-14).                                                                                                       |
| Data tujuan refund atau bukti bayar bocor                                             | Kerugian finansial dan risiko privasi                               | NFR-01, NFR-02, validasi format, dan pemeriksaan admin sebelum memproses.                                                                                          |
| Satu-satunya admin lupa password                                                      | Operasional kos terhenti                                            | Prosedur pemulihan oleh pemilik melalui akses server atau _seed_ (FR-01).                                                                                          |
| Kamar dari sewa Berakhir tidak segera diperbarui admin                                | Kamar kosong tidak dapat disewa, atau status tidak sesuai kenyataan | Dashboard menampilkan kamar yang menunggu tindakan admin (FR-19).                                                                                                  |
| Pengguna menganggap pembayaran simulasi sebagai transaksi nyata                       | Kesalahpahaman                                                      | Penanda simulasi pada proses pembayaran, status, dan bukti (NFR-09).                                                                                               |
| Tarif layanan belum jelas                                                             | Perselisihan tagihan                                                | Tetapkan tarif, siklus, dan aturan layanan sebelum fitur diaktifkan (K-05).                                                                                        |

---

## 13. Kriteria Penerimaan Produk

### 13.1 Daftar Kriteria

MVP memenuhi kebutuhan dasar apabila:

| ID    | Kriteria                                                                                                                                                                                                                                                                                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KP-01 | Admin dapat mengelola kamar, tipe, harga bulanan, diskon persen per periode, dan peraturan kos.                                                                                                                                                                                          |
| KP-02 | Pengunjung dapat melihat informasi kos dan kamar; pengguna dapat mendaftar (email dan password), masuk, dan mengganti password wajib setelah reset oleh admin; admin dapat menonaktifkan/mengaktifkan akun yang memenuhi syarat.                                                         |
| KP-03 | Pengguna dapat mengisi data identitas dan mengunggah dokumen.                                                                                                                                                                                                                            |
| KP-04 | Admin dapat menyetujui, meminta perbaikan sementara, atau menolak final identitas dengan alasan yang sesuai; riwayat unggahan tersimpan.                                                                                                                                                 |
| KP-05 | Calon penyewa dengan identitas belum Disetujui tidak dapat memilih kamar atau membayar sewa awal; penyewa aktif tetap dapat memperpanjang dan membayar tagihan meski identitasnya berstatus Perlu Perbaikan.                                                                             |
| KP-06 | Pengguna dengan identitas Disetujui hanya dapat memilih kamar berstatus Tersedia dan melihat rincian harga yang dibulatkan ke Rupiah terdekat.                                                                                                                                           |
| KP-07 | Pembayaran sewa awal dan perpanjangan tidak dapat dilanjutkan tanpa persetujuan peraturan; waktu dan versi peraturan tersimpan.                                                                                                                                                          |
| KP-08 | Saat pembayaran sewa dikirim bersama bukti bayar yang valid, kamar menjadi Terkunci. Jika dua pengguna membayar kamar yang sama bersamaan, hanya satu yang berhasil dan yang lain diberi tahu tanpa transaksi tercatat maupun berkas tersimpan.                                          |
| KP-09 | Setiap percobaan pembayaran menghasilkan catatan transaksi, bukti bayar tersimpan, dan bukti transaksi otomatis berpenanda simulasi.                                                                                                                                                     |
| KP-10 | Admin dapat menyetujui atau menolak pembayaran. Penolakan wajib beralasan sah, melepas kamar, dan transaksi tetap tersimpan.                                                                                                                                                             |
| KP-11 | Persetujuan pembayaran sewa awal mengaktifkan peran Penyewa, mencatat tanggal mulai, tanggal acuan, bulan akumulasi, dan tanggal akhir, serta mengubah kamar menjadi Terisi.                                                                                                             |
| KP-12 | Pengguna dengan sewa aktif, transaksi sewa awal Menunggu Verifikasi, atau nomor identitas yang sudah dipakai sewa aktif diblokir keras saat mengirim pembayaran sewa awal.                                                                                                               |
| KP-13 | Penyewa dapat mengajukan refund pembayaran sewa dalam 24 jam sejak disetujui (atau mengajukan ulang 1 kali dalam 24 jam sejak penolakan) dengan formulir tujuan lengkap; pengajuan di luar syarat ditolak sistem.                                                                        |
| KP-14 | Admin dapat memproses refund dalam 48 jam (penolakan hanya karena data tujuan tidak valid). Disetujui atas sewa awal membuat sewa Dibatalkan, peran dicabut, dan kamar Tersedia; atas perpanjangan mengurangi bulan akumulasi (dan mengakhiri sewa bila tanggal akhir baru sudah lewat). |
| KP-15 | Pengguna dapat melihat status refund miliknya (termasuk mantan penyewa secara hanya baca).                                                                                                                                                                                               |
| KP-16 | Admin dapat membuat dan membatalkan tagihan layanan tambahan (dari Belum Dibayar/Terlambat); penyewa dan mantan penyewa dapat melihat status dan membayar (simulasi + bukti bayar), termasuk saat status Terlambat.                                                                      |
| KP-17 | Penyewa dapat mengajukan pengaduan dan melihat perkembangan penanganannya hingga Selesai (tanpa _reopen_).                                                                                                                                                                               |
| KP-18 | Penyewa dapat memperpanjang sewa (maks. di tanggal akhir, tanpa perpanjangan Menunggu Verifikasi atau refund aktif); setelah disetujui, tanggal akhir bertambah menurut BR-02; jika masih Menunggu Verifikasi saat tanggal akhir lewat, sewa tetap Aktif hingga diputuskan.              |
| KP-19 | Pada pukul 00:00 WIB setelah tanggal akhir (tanpa perpanjangan Menunggu Verifikasi), sewa Berakhir dan peran dicabut; kamar tetap Terisi sampai admin mengubahnya.                                                                                                                       |
| KP-20 | Sistem menampilkan pengingat masa sewa dan tagihan serta notifikasi perubahan status di portal.                                                                                                                                                                                          |
| KP-21 | Dashboard admin menampilkan antrean pekerjaan operasional beserta penanda "Terlambat ditinjau".                                                                                                                                                                                          |
| KP-22 | Hak akses diterapkan di sisi server, termasuk perlindungan berkas identitas dan bukti bayar.                                                                                                                                                                                             |
| KP-23 | Status dan keputusan penting memiliki riwayat yang dapat ditelusuri pada AuditLog; transaksi yang ditolak tidak dihapus.                                                                                                                                                                 |
| KP-24 | Admin dapat membuat sewa manual bagi akun beridentitas Disetujui pada kamar Tersedia tanpa transaksi pembayaran, ditandai "dibuat manual" di laporan, dan tercatat di AuditLog.                                                                                                          |
| KP-25 | Pengguna dapat membatalkan pembayaran miliknya yang masih Menunggu Verifikasi; transaksi tetap tersimpan dengan status Dibatalkan. |

### 13.2 Matriks Keterlacakan

BR-01 dan BR-02 berlaku lintas persyaratan. NFR-01 dipetakan ke KP-22, NFR-03 ke KP-08, KP-12, dan KP-23.

| FR    | Aturan bisnis              | Kriteria penerimaan |
| ----- | -------------------------- | ------------------- |
| FR-01 | BR-01, BR-08, BR-19, BR-21 | KP-02, KP-22        |
| FR-02 | BR-03, BR-04               | KP-02, KP-06        |
| FR-03 | BR-03, BR-06, BR-21        | KP-01, KP-23        |
| FR-04 | BR-08                      | KP-03               |
| FR-05 | BR-08, BR-09, BR-10, BR-11 | KP-04, KP-05, KP-12 |
| FR-06 | BR-03, BR-04, BR-11        | KP-05, KP-06, KP-12 |
| FR-07 | BR-15                      | KP-07               |
| FR-08 | BR-05, BR-06, BR-11        | KP-08, KP-09, KP-12 |
| FR-09 | BR-05, BR-12 | KP-10, KP-25 |
| FR-10 | BR-13, BR-19               | KP-09               |
| FR-11 | BR-02, BR-07               | KP-11               |
| FR-12 | BR-14                      | KP-13               |
| FR-13 | BR-14                      | KP-14, KP-15        |
| FR-14 | BR-16, BR-19               | KP-16               |
| FR-15 | BR-17, BR-19               | KP-17               |
| FR-16 | BR-02, BR-03, BR-08, BR-18 | KP-18               |
| FR-17 | BR-02, BR-19               | KP-19               |
| FR-18 | BR-20                      | KP-20               |
| FR-19 | BR-06, BR-14               | KP-21               |
| FR-20 | BR-07, BR-21               | KP-23               |
| FR-21 | BR-02, BR-04, BR-07, BR-11 | KP-24               |

---

## 14. Tahapan Pengembangan

**Tahap 1 — Fondasi dan Penyewaan:** autentikasi, reset password, penonaktifan akun, dan hak akses; data kos, kamar, tipe, harga bulanan, diskon, dan aturan; formulir identitas dan verifikasi; pemilihan kamar dan penyewaan langsung; penguncian kamar; persetujuan peraturan; simulasi pembayaran dengan unggah bukti dan verifikasi admin; bukti transaksi; aktivasi penyewa, buat sewa manual, dan pencatatan masa sewa.

**Tahap 2 — Operasional Penyewa:** riwayat transaksi dan akses hanya baca mantan penyewa; refund (termasuk pengajuan ulang terbatas); tagihan layanan tambahan; pengaduan; perpanjangan; berakhirnya masa sewa pukul 00:00 WIB; pengingat dan notifikasi portal; dashboard dan laporan dasar.

**Tahap 3 — Pengembangan Fitur:** pembayaran QRIS real-time (15.1), booking (15.2), chatbot (15.3), dan fitur lanjutan lain pada Bagian 4.2.

---

## 15. Pengembangan Fitur

### 15.1 Pembayaran Real-Time dengan QRIS

#### 15.1.1 Tujuan dan Ruang Lingkup

Menggantikan simulasi pembayaran (termasuk unggah bukti bayar) dengan pembayaran QRIS sungguhan yang statusnya dikonfirmasi penyedia pembayaran secara real-time. Cakupan awal adalah semua pembayaran yang pada MVP disimulasikan: sewa awal, perpanjangan, dan tagihan layanan tambahan (K-20).

Tidak termasuk: perubahan alur verifikasi identitas, persetujuan peraturan, atau metode pembayaran selain QRIS. Dampak pada refund dibatasi pada hal yang dicatat di 15.1.5.

Prasyarat: penyedia pembayaran dan akun merchant QRIS (K-16), lingkungan uji (sandbox) dari penyedia, dan kebijakan refund untuk uang sungguhan (K-21).

#### 15.1.2 Aturan Bisnis QRIS

**QR-01 — QR per transaksi.** Setiap transaksi memakai satu QR dinamis dengan nominal tetap sama dengan nilai tagihan dan referensi unik. QR tidak dipakai ulang.

**QR-02 — Masa berlaku.** Setiap QR memiliki batas waktu (K-18). Setelah itu status menjadi Kedaluwarsa dan QR tidak dapat dibayar.

**QR-03 — Penguncian kamar.** Pada sewa awal, kamar Terkunci saat transaksi dibuat (sebelum meminta QR ke penyedia) dan dilepas otomatis saat QR gagal terbit, Kedaluwarsa, atau Gagal. Kamar menjadi Terisi saat sewa diaktifkan. Karena identitas sudah Disetujui sebelum pemilihan kamar, tidak ada pembayaran sebelum identitas terverifikasi.

**QR-04 — Sumber kebenaran status.** Status Terkonfirmasi hanya berasal dari pemberitahuan server penyedia yang tervalidasi, atau pengecekan status langsung ke penyedia. Tindakan di browser pengguna tidak mengubah status pembayaran.

**QR-05 — Kecocokan nominal.** Nominal yang dibayar harus sama persis dengan nominal transaksi. Jika berbeda, transaksi berstatus Perlu Penanganan dan sewa tidak diaktifkan.

**QR-06 — Idempoten.** Pemberitahuan yang sama yang diterima berulang tidak boleh menghasilkan aktivasi ganda, bukti ganda, atau perubahan status ganda.

**QR-07 — Aktivasi setelah konfirmasi.** Setelah Terkonfirmasi, sistem langsung mengaktifkan sewa dan peran Penyewa (sewa awal), memperbarui bulan akumulasi dan tanggal akhir (perpanjangan), atau menandai tagihan Lunas, tanpa verifikasi manual admin (K-17). Admin tetap dapat melihat seluruh transaksi dan menangani yang Perlu Penanganan.

**QR-08 — Dana masuk terlambat.** Jika pembayaran diterima setelah QR Kedaluwarsa (kamar mungkin sudah dikunci atau disewa pengguna lain), sewa tidak diaktifkan dan transaksi berstatus Perlu Penanganan. Admin menanganinya sesuai K-22. Transaksi tidak dihapus.

**QR-09 — Penanda transaksi.** Transaksi QRIS tidak berpenanda simulasi dan memuat metode QRIS serta referensi penyedia pada bukti. Transaksi simulasi MVP tetap berpenanda simulasi.

**QR-10 — Refund transaksi QRIS.** Jendela 24 jam pertama dihitung sejak status Terkonfirmasi. Sistem mencatat pengajuan, penolakan, pengajuan ulang, dan keputusan seperti pada MVP. Pengembalian dana dilakukan admin di luar aplikasi ke tujuan yang diisi penyewa, lalu admin menandai Selesai (K-21).

#### 15.1.3 Alur Pembayaran QRIS

**A. Sewa awal**

1. Pengguna dengan identitas Disetujui memilih kamar Tersedia dan periode, lalu mencentang peraturan.
2. Sistem memvalidasi kamar, batas transaksi ganda, dan BR-11, mengunci kamar lebih dulu, lalu mencatat transaksi, kemudian meminta QR dinamis dari penyedia. Jika permintaan QR gagal, status transaksi dicatat sebagai **Gagal** (tidak dihapus, sesuai BR-21) dan kunci kamar dilepas.
3. Sistem menampilkan QR, nominal, dan sisa waktu. Status: Menunggu Pembayaran.
4. Pengguna membayar melalui aplikasi bank atau dompet digital pilihannya.
5. Penyedia mengirim pemberitahuan. Sistem memvalidasi keaslian, referensi, dan nominal, lalu mengubah status menjadi Terkonfirmasi.
6. Sistem menghasilkan bukti, mengaktifkan sewa, mengubah kamar menjadi Terisi, dan memberikan peran Penyewa. Halaman pembayaran menampilkan hasil tanpa pengguna memuat ulang manual.

**B. QR kedaluwarsa.** Sebelum menyatakan Kedaluwarsa, sistem memeriksa status langsung ke penyedia. Jika belum dibayar, status menjadi Kedaluwarsa dan kunci kamar dilepas. Transaksi tetap tersimpan. Pengguna mengulang dari pemilihan kamar sebagai transaksi baru.

**C. Dana tidak sesuai atau terlambat.** Transaksi masuk antrean Perlu Penanganan. Admin menyelesaikan dan mencatat alasan serta hasilnya.

**D. Perpanjangan dan tagihan layanan.** Sama dengan alur A tanpa pemilihan kamar dan tanpa penguncian kamar.

#### 15.1.4 Status Pembayaran QRIS

| Dari                                 | Ke                  | Pelaku | Syarat                                                        |
| ------------------------------------ | ------------------- | ------ | ------------------------------------------------------------- |
| (baru)                               | Menunggu Pembayaran | Sistem | Transaksi dibuat dan QR berhasil diterbitkan                  |
| (baru)                               | Gagal               | Sistem | Permintaan QR ke penyedia gagal (kunci kamar dilepas)         |
| Menunggu Pembayaran                  | Terkonfirmasi       | Sistem | Pemberitahuan valid, nominal sesuai, sebelum kedaluwarsa      |
| Menunggu Pembayaran                  | Kedaluwarsa         | Sistem | Batas waktu terlampaui dan penyedia belum menerima pembayaran |
| Menunggu Pembayaran                  | Gagal               | Sistem | Penyedia melaporkan kegagalan                                 |
| Kedaluwarsa atau Menunggu Pembayaran | Perlu Penanganan    | Sistem | Dana masuk terlambat atau nominal berbeda                     |
| Perlu Penanganan                     | Selesai Ditangani   | Admin  | Alasan dan hasil penanganan dicatat                           |

#### 15.1.5 Dampak pada Ketentuan MVP

| Ketentuan MVP                                       | Perubahan saat QRIS aktif                                                                                                                                        |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BR-05 Simulasi pembayaran dan unggah bukti          | Digantikan pembayaran sungguhan tanpa unggah bukti bayar. Transaksi simulasi lama tetap tersimpan.                                                               |
| BR-06 Penguncian kamar                              | Kunci dimulai saat transaksi dibuat dan berakhir otomatis saat QR gagal terbit atau Kedaluwarsa (ketentuan tanpa kedaluwarsa otomatis tidak berlaku untuk QRIS). |
| FR-09 dan BR-12 Verifikasi dan penolakan oleh admin | Digantikan konfirmasi otomatis penyedia (K-17). Hasil gagal diwakili status Kedaluwarsa, Gagal, atau Perlu Penanganan.                                           |
| BR-14 Refund                                        | Jendela 24 jam pertama dihitung dari status Terkonfirmasi. Pengembalian dana sesuai K-21.                                                                        |
| NFR-09 Kejelasan simulasi                           | Berlaku hanya untuk transaksi simulasi.                                                                                                                          |
| BR-13 Bukti transaksi                               | Ditambah metode QRIS dan referensi penyedia.                                                                                                                     |

#### 15.1.6 Persyaratan Fungsional QRIS

- **FQ-01 Penerbitan QR.** Meminta QR dinamis ke penyedia per transaksi dengan nominal dan referensi unik; menampilkan QR, nominal, dan sisa waktu.
- **FQ-02 Status real-time.** Halaman pembayaran menampilkan perubahan status tanpa muat ulang manual.
- **FQ-03 Penerimaan pemberitahuan.** Endpoint khusus yang memvalidasi keaslian pemberitahuan, mencocokkan referensi dan nominal, dan bersifat idempoten.
- **FQ-04 Pengecekan status langsung.** Sebelum menyatakan Kedaluwarsa, sistem memeriksa status ke penyedia agar pembayaran yang pemberitahuannya terlambat tidak salah dinyatakan kedaluwarsa.
- **FQ-05 Aktivasi otomatis.** Menjalankan QR-07 tepat satu kali per transaksi Terkonfirmasi.
- **FQ-06 Bukti QRIS.** Memuat nomor transaksi, referensi penyedia, waktu konfirmasi, metode, nominal, dan status.
- **FQ-07 Antrean penanganan.** Admin melihat transaksi Perlu Penanganan dan mencatat penyelesaiannya beserta alasan.
- **FQ-08 Pembedaan pada dashboard dan laporan.** Transaksi QRIS dibedakan dari transaksi simulasi.

#### 15.1.7 Persyaratan Nonfungsional QRIS

- **NQ-01** Kunci dan rahasia penyedia disimpan pada penyimpanan rahasia, tidak pada kode atau sisi klien. Seluruh komunikasi memakai HTTPS.
- **NQ-02** Pemberitahuan penyedia divalidasi keasliannya sebelum diproses. Permintaan tidak valid ditolak dan dicatat.
- **NQ-03** Penguncian kamar, pembuatan transaksi, dan perubahan status bersifat atomik; tidak ada status sukses palsu.
- **NQ-04** Pemberitahuan ganda, terlambat, atau tidak berurutan ditangani tanpa efek ganda.
- **NQ-05** Setiap transaksi menyimpan referensi dan waktu dari penyedia agar dapat dicocokkan dengan laporan penyedia (rekonsiliasi).
- **NQ-06** Perubahan status transaksi QRIS tercatat pada AuditLog beserta sumbernya (penyedia atau admin).
- **NQ-07** Seluruh batas waktu QR memakai satu sumber waktu server dan zona waktu tunggal WIB.
- **NQ-08** Fitur harus lulus pengujian pada lingkungan sandbox penyedia sebelum dipakai pada produksi.

#### 15.1.8 Risiko QRIS

| Risiko                                                                                            | Mitigasi                                                                                 |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Pemberitahuan penyedia terlambat atau hilang, pengguna sudah membayar tetapi status belum berubah | FQ-04, pesan yang jelas kepada pengguna, dan antrean admin.                              |
| Dana masuk setelah QR kedaluwarsa                                                                 | QR-08 dan K-22.                                                                          |
| Pemberitahuan palsu                                                                               | NQ-02.                                                                                   |
| Pemberitahuan ganda                                                                               | QR-06 dan NQ-04.                                                                         |
| Masa berlaku QR terlalu pendek atau terlalu panjang                                               | Terlalu pendek merugikan pembayar, terlalu panjang mengunci kamar. Ditetapkan pada K-18. |
| Biaya layanan penyedia tidak terduga                                                              | Ditetapkan pada K-19.                                                                    |
| Gangguan penyedia saat menerbitkan QR                                                             | Transaksi dicatat Gagal dan kunci kamar langsung dilepas (alur A langkah 2).             |
| Kesalahan transfer saat refund manual                                                             | Validasi data tujuan, pemeriksaan nama pemilik rekening, dan catatan audit.              |

#### 15.1.9 Kriteria Penerimaan QRIS

1. QR dinamis terbit per transaksi dengan nominal sesuai dan menampilkan sisa waktu.
2. Pembayaran valid mengubah status menjadi Terkonfirmasi otomatis tanpa muat ulang manual.
3. Konfirmasi memicu aktivasi tepat satu kali, walaupun pemberitahuan dikirim berulang.
4. Pemberitahuan tidak valid ditolak dan tidak mengubah status.
5. QR kedaluwarsa atau gagal terbit melepas kunci kamar dan tidak dapat dibayar; transaksi tetap tercatat.
6. Pembayaran terlambat atau berbeda nominal tidak mengaktifkan sewa dan muncul pada antrean admin.
7. Dua pengguna tidak dapat memiliki QR aktif untuk kamar yang sama pada saat bersamaan.
8. Bukti QRIS memuat metode dan referensi penyedia.
9. Transaksi simulasi lama tetap tersimpan dengan penanda simulasi.
10. Fitur lulus pengujian sandbox.

#### 15.1.10 Keputusan Terbuka QRIS

Keputusan yang masih diperlukan untuk fitur ini tercatat sebagai K-16 sampai K-22 pada Bagian 16.

### 15.2 Booking (Pemesanan Kamar di Muka)

Booking dikeluarkan dari MVP. MVP hanya mendukung penyewaan langsung pada kamar Tersedia, dan dokumen ini tidak mendefinisikan aturan booking.

Saat fitur ini dikembangkan, hal berikut harus diputuskan terlebih dahulu karena sengaja ditunda dari MVP:

- Masa penahanan kamar dan kedaluwarsanya.
- Pembatalan booking dan dampaknya pada kamar.
- Definisi tabrakan periode, termasuk hari pergantian penghuni.
- Perbedaan tanggal mulai yang diminta dan tanggal mulai yang disetujui.
- Ada atau tidaknya pembayaran saat booking, termasuk DP.
- Keterkaitannya dengan verifikasi identitas, refund, dan pembayaran QRIS.

Aturan booking dirumuskan setelah hal-hal di atas diputuskan.

### 15.3 Chatbot

#### 15.3.1 Tujuan dan Ruang Lingkup

Chatbot menjawab pertanyaan umum pengunjung, calon penyewa, dan penyewa berdasarkan informasi resmi kos, sehingga pertanyaan berulang tentang kamar, harga, fasilitas, dan peraturan tidak harus dijawab admin. Chatbot hanya menjawab pertanyaan; chatbot tidak menjalankan transaksi dan tidak dibutuhkan oleh alur MVP mana pun.

#### 15.3.2 Aturan Bisnis

**CB-01 — Sumber jawaban.** Chatbot menjawab berdasarkan informasi resmi yang dikelola admin dan tidak boleh mengarang harga, ketersediaan, aturan, atau kebijakan kos.

**CB-02 — Batas kewenangan.** Chatbot tidak berwenang menyetujui identitas, memverifikasi pembayaran, memutuskan refund, atau menjalankan transaksi.

**CB-03 — Pertanyaan yang tidak terjawab.** Pertanyaan yang tidak dapat dijawab diarahkan untuk ditangani admin.

**CB-04 — Akses.** Chatbot dapat digunakan oleh pengunjung, calon penyewa, penyewa, dan admin.

**CB-05 — Privasi.** Dokumen identitas dan data pribadi pengguna tidak dikirim ke chatbot atau layanan AI eksternal tanpa dasar dan pengamanan yang sesuai.

#### 15.3.3 Persyaratan Fungsional

- **FC-01 Basis informasi.** Admin mengelola informasi resmi yang menjadi sumber jawaban (entitas ChatbotKnowledge: informasi resmi sumber jawaban chatbot).
- **FC-02 Jawaban pertanyaan umum.** Chatbot menjawab berdasarkan basis informasi tersebut.
- **FC-03 Penanganan pertanyaan tidak terjawab.** Sistem mengarahkan pertanyaan yang tidak dapat dijawab kepada admin.

#### 15.3.4 Risiko

| Risiko                                                                            | Mitigasi                                                                                                       |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Jawaban chatbot tidak akurat, sehingga pengguna menerima informasi kos yang salah | CB-01: gunakan sumber resmi, hindari jawaban tanpa dasar, dan arahkan pertanyaan yang belum terjawab ke admin. |
| Data pribadi terkirim ke layanan AI eksternal                                     | CB-05.                                                                                                         |

#### 15.3.5 Kriteria Penerimaan

1. Chatbot memberikan jawaban berdasarkan informasi resmi kos dan tidak menjalankan transaksi.
2. Pertanyaan yang tidak dapat dijawab diarahkan kepada admin.
3. Admin dapat mengelola informasi yang menjadi sumber jawaban.

#### 15.3.6 Keputusan Terbuka

Penyedia AI, biaya, batas penggunaan, dan pengelolaan sumber informasi dicatat sebagai K-13 pada Bagian 16.

---

## 16. Keputusan Terbuka dan Keputusan yang Telah Ditetapkan

Kolom Default/Keputusan berisi ketentuan yang dipakai dalam dokumen ini. Tanda — berarti belum ada default dan keputusan masih diperlukan.

| ID   | Status         | Jenis             | Keputusan yang diperlukan                                                                                           | Default / Keputusan                                                                                                               | Dibutuhkan sebelum |
| ---- | -------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| K-01 | Terbuka        | Bisnis            | Nominal harga bulanan untuk setiap tipe kamar                                                                       | —                                                                                                                                 | SRS                |
| K-02 | Terbuka        | Bisnis            | Persentase diskon sewa enam bulan dan satu tahun                                                                    | —                                                                                                                                 | SRS                |
| K-03 | Terbuka        | Bisnis            | Target waktu tinjauan admin untuk identitas dan pembayaran (kamar Terkunci selama pembayaran belum diputuskan)      | Usulan 24 jam; bila terlampaui dashboard menandai "Terlambat ditinjau" tanpa _auto-approve_                                       | SRS                |
| K-04 | Terbuka        | Bisnis            | Dokumen identitas yang diterima, kriteria penolakan final, dan apakah pengguna Ditolak Final dapat mengajukan ulang | Tidak dapat mengajukan ulang melalui aplikasi; menghubungi admin                                                                  | SRS                |
| K-05 | Terbuka        | Bisnis            | Daftar layanan tambahan, tarif, siklus penagihan, wajib atau opsional                                               | —                                                                                                                                 | Tahap 2            |
| K-06 | Terbuka        | Bisnis            | Berapa hari sebelum akhir sewa pengingat tampil, dan kapan tagihan dianggap terlambat                               | —                                                                                                                                 | Tahap 2            |
| K-07 | **Ditetapkan** | Bisnis            | Jam mulai dan berakhirnya sewa pada tanggal bersangkutan                                                            | Berbasis hari tanpa jam (WIB): aktif sejak disetujui/dibuat manual, berakhir pukul 00:00 WIB setelah tanggal akhir (BR-02, BR-19) | Selesai            |
| K-08 | Terbuka        | Bisnis            | Perpanjangan boleh diajukan kapan saja selama sewa aktif, atau hanya pada rentang tertentu sebelum berakhir         | Kapan saja selama sewa aktif, paling lambat pada tanggal akhir                                                                    | SRS                |
| K-09 | **Ditetapkan** | Bisnis            | Refund sewa awal ketika sudah ada perpanjangan                                                                      | Tidak dapat diajukan jika sudah ada perpanjangan Disetujui maupun Menunggu Verifikasi (BR-14)                                     | Selesai            |
| K-10 | Terbuka        | Bisnis            | Persetujuan peraturan pada perpanjangan dan tagihan layanan                                                         | Wajib pada sewa awal dan perpanjangan; tidak pada tagihan layanan                                                                 | SRS                |
| K-11 | **Ditetapkan** | Bisnis            | Alasan formal yang membolehkan admin menolak refund                                                                 | Hanya data tujuan tidak valid; pengguna boleh mengajukan ulang 1 kali dalam 24 jam sejak penolakan (BR-14)                        | Selesai            |
| K-12 | Terbuka        | Teknis            | Framework, database, hosting, dan penyimpanan dokumen                                                               | —                                                                                                                                 | SDD                |
| K-13 | Terbuka        | Teknis dan bisnis | Chatbot (15.3): penyedia AI, biaya, batas penggunaan, pengelolaan sumber informasi                                  | —                                                                                                                                 | Tahap 3 (chatbot)  |
| K-14 | **Ditetapkan** | Bisnis | Format ekspor dan filter laporan | Format ekspor CSV dan PDF; filter `date_from`, `date_to`, `type`, dan `status` | Selesai |
| K-15 | Terbuka        | Bisnis            | Apakah notifikasi email atau WhatsApp masuk tahap berikutnya                                                        | Di luar MVP                                                                                                                       | Setelah Tahap 2    |
| K-16 | Terbuka        | Teknis            | Penyedia pembayaran dan model merchant QRIS                                                                         | —                                                                                                                                 | Tahap 3 (QRIS)     |
| K-17 | Terbuka        | Bisnis            | Setelah konfirmasi QRIS, aktivasi otomatis atau tetap diverifikasi admin                                            | Otomatis (QR-07)                                                                                                                  | Tahap 3 (QRIS)     |
| K-18 | Terbuka        | Bisnis            | Masa berlaku QR (menentukan lama kamar terkunci)                                                                    | —                                                                                                                                 | Tahap 3 (QRIS)     |
| K-19 | Terbuka        | Bisnis            | Pihak yang menanggung biaya layanan penyedia                                                                        | —                                                                                                                                 | Tahap 3 (QRIS)     |
| K-20 | Terbuka        | Bisnis            | Cakupan QRIS                                                                                                        | Semua pembayaran: sewa awal, perpanjangan, tagihan layanan                                                                        | Tahap 3 (QRIS)     |
| K-21 | Terbuka        | Bisnis            | Refund pada transaksi QRIS                                                                                          | Dicatat sistem; pengembalian dana manual oleh admin di luar aplikasi                                                              | Tahap 3 (QRIS)     |
| K-22 | Terbuka        | Bisnis            | Penanganan dana masuk terlambat atau berbeda nominal                                                                | Ditangani admin; pengembalian dana dicatat                                                                                        | Tahap 3 (QRIS)     |
