import {
  BILL_STATUS,
  COMPLAINT_STATUS,
  IDENTITY_STATUS,
  LEASE_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PAYMENT_TYPE,
  REFUND_STATUS,
  ROOM_STATUS,
} from '@/constants/enums';

export const DEMO_KOS_PROFILE = {
  name: 'E-Kos Harmoni Yogyakarta',
  address: 'Jl. Ringroad Selatan No. 48, Banguntapan, Bantul, DI Yogyakarta',
  contactPhone: '0812-2700-4488',
  description:
    'Kos satu lokasi yang hangat, tenang, bersih, dan terkelola langsung oleh pemilik. Dekat dengan kampus, akses mudah, serta pengelolaan sewa dan layanan serba transparan.',
};

export const DEMO_DISCOUNTS = {
  1: 0,
  6: 5,
  12: 10,
};

export const DEMO_ROOMS = [
  {
    id: 'room-a101',
    roomNumber: 'A-101',
    floor: 1,
    status: ROOM_STATUS.AVAILABLE,
    size: '3.5 × 4 m',
    accent: '#E9D9C8',
    roomType: {
      id: 'rt-deluxe',
      name: 'Deluxe Kayu Hangat',
      description:
        'Kamar bernuansa kayu natural dengan pencahayaan pagi lembut menghadap taman dalam. Tenang untuk kuliah, bekerja, dan beristirahat.',
      facilities: ['AC Inverter', 'Kamar Mandi Dalam', 'Wi-Fi 100 Mbps', 'Meja Kayu', 'Jendela Taman'],
      monthlyPrice: 1650000,
    },
  },
  {
    id: 'room-a102',
    roomNumber: 'A-102',
    floor: 1,
    status: ROOM_STATUS.LOCKED,
    lockedHours: 26,
    size: '3.5 × 4 m',
    accent: '#EDE3D4',
    roomType: {
      id: 'rt-deluxe',
      name: 'Deluxe Kayu Hangat',
      description:
        'Kamar sedang terkunci sementara selama pembayaran sewa awal menunggu keputusan verifikasi Admin.',
      facilities: ['AC Inverter', 'Kamar Mandi Dalam', 'Wi-Fi 100 Mbps', 'Lemari 2 Pintu'],
      monthlyPrice: 1650000,
    },
  },
  {
    id: 'room-b201',
    roomNumber: 'B-201',
    floor: 2,
    status: ROOM_STATUS.AVAILABLE,
    size: '4 × 4.5 m',
    accent: '#DCE6DE',
    roomType: {
      id: 'rt-studio',
      name: 'Studio Balkon Sage',
      description:
        'Tipe terluas dengan balkon pribadi menghadap udara segar sore hari, cocok untuk kenyamanan tinggal jangka panjang.',
      facilities: ['Balkon Pribadi', 'AC Inverter', 'Water Heater', 'Smart TV', 'Kamar Mandi Dalam'],
      monthlyPrice: 2100000,
    },
  },
  {
    id: 'room-b204',
    roomNumber: 'B-204',
    floor: 2,
    status: ROOM_STATUS.OCCUPIED,
    leaseEndedNeedsAction: true,
    size: '3 × 3.5 m',
    accent: '#E6DED5',
    roomType: {
      id: 'rt-standard',
      name: 'Standard Minimalis',
      description: 'Kamar ringkas, bersih, dan hangat dengan ventilasi silang yang baik.',
      facilities: ['Wi-Fi 100 Mbps', 'Kasur Springbed', 'Meja Kerja', 'Lemari Pakaian'],
      monthlyPrice: 1250000,
    },
  },
  {
    id: 'room-a105',
    roomNumber: 'A-105',
    floor: 1,
    status: ROOM_STATUS.MAINTENANCE,
    size: '3 × 3.5 m',
    accent: '#E8E3DC',
    roomType: {
      id: 'rt-standard',
      name: 'Standard Minimalis',
      description: 'Sedang dalam peremajaan cat dinding dan servis AC berkala.',
      facilities: ['Wi-Fi 100 Mbps', 'Kasur Springbed', 'Lemari Pakaian'],
      monthlyPrice: 1250000,
    },
  },
];

export const DEMO_HOUSE_RULE = {
  id: 'hr-v2',
  version: 2,
  publishedAt: '2026-12-01T09:00:00+07:00',
  rules: [
    'Menjaga ketenangan lingkungan kos mulai pukul 22.00 WIB hingga 06.00 WIB.',
    'Satu kamar hanya dihuni oleh satu penyewa terdaftar sesuai dokumen identitas yang disetujui (BR-11).',
    'Masa sewa berlaku hingga pukul 23:59:59 WIB pada tanggal akhir; perpanjangan diajukan paling lambat di tanggal akhir.',
    'Menjaga kebersihan kamar serta fasilitas bersama; kerusakan dapat dilaporkan langsung melalui menu Pengaduan di Portal.',
    'Tamu wajib melapor kepada pengelola dan mematuhi batas jam bertamu maksimal pukul 21.00 WIB.',
  ],
};

export const DEMO_IDENTITY = {
  fullName: 'Raka Pratama',
  phoneNumber: '081234567890',
  idNumber: '3404120102030004',
  status: IDENTITY_STATUS.APPROVED,
  reason: null,
  fixInstruction: null,
  history: [
    {
      id: 'id-v2',
      version: 2,
      status: IDENTITY_STATUS.APPROVED,
      submittedAt: '2026-12-02T10:15:00+07:00',
      verifiedAt: '2026-12-02T13:20:00+07:00',
      fileName: 'ktp-raka-v2.jpg',
    },
    {
      id: 'id-v1',
      version: 1,
      status: IDENTITY_STATUS.NEEDS_REVISION,
      reason: 'Foto KTP sedikit buram pada bagian NIK.',
      fixInstruction: 'Unggah ulang dengan pencahayaan terang tanpa pantulan lampu.',
      submittedAt: '2026-12-01T19:00:00+07:00',
      verifiedAt: '2026-12-02T08:10:00+07:00',
      fileName: 'ktp-raka-v1.jpg',
    },
  ],
};

export const DEMO_LEASE = {
  id: 'lease-1',
  roomNumber: 'A-101',
  roomType: 'Deluxe Kayu Hangat',
  monthlyPrice: 1650000,
  startDate: '2026-06-06',
  anchorDate: '2026-06-06',
  accumulatedMonths: 6,
  endDate: '2026-12-12',
  status: LEASE_STATUS.ACTIVE,
  isManual: false,
  renewals: [],
};

export const DEMO_PAYMENTS = [
  {
    id: 'pay-001',
    transactionCode: 'TRX-INIT-89210',
    receiptNumber: 'RCP-20261206-0042',
    userName: 'Raka Pratama',
    type: PAYMENT_TYPE.INITIAL_RENT,
    roomNumber: 'A-102',
    durationMonths: 6,
    amount: 9405000,
    paymentMethod: PAYMENT_METHOD.TRANSFER_BANK,
    status: PAYMENT_STATUS.PENDING_VERIFICATION,
    isSimulation: true,
    isOverdueReview: true,
    waitingHours: 26,
    submittedAt: '2026-12-05T19:30:00+07:00',
  },
  {
    id: 'pay-002',
    transactionCode: 'TRX-REN-44210',
    receiptNumber: 'RCP-20261206-0039',
    userName: 'Raka Pratama',
    type: PAYMENT_TYPE.RENEWAL,
    roomNumber: 'A-101',
    durationMonths: 6,
    amount: 9405000,
    paymentMethod: PAYMENT_METHOD.EWALLET,
    status: PAYMENT_STATUS.APPROVED,
    isSimulation: true,
    isOverdueReview: false,
    submittedAt: '2026-12-06T08:00:00+07:00',
    decidedAt: '2026-12-06T10:00:00+07:00',
  },
];

export const DEMO_REFUNDS = [
  {
    id: 'ref-001',
    paymentTransactionId: 'pay-002',
    transactionCode: 'TRX-REN-44210',
    userName: 'Raka Pratama',
    attemptNumber: 1,
    reason: 'Perubahan rencana penempatan magang ke luar kota.',
    destinationType: 'BANK',
    destinationName: 'BCA',
    destinationNumberMasked: '******4821',
    destinationNumberFull: '8820194821',
    destinationAccountName: 'Raka Pratama',
    amount: 9405000,
    status: REFUND_STATUS.PENDING_REVIEW,
    isOverdueReview: true,
    waitingHours: 51,
    submittedAt: '2026-12-04T19:00:00+07:00',
  },
];

export const DEMO_BILLS = [
  {
    id: 'bill-001',
    serviceName: 'Wi-Fi Kecepatan Tinggi',
    periodLabel: 'November 2026',
    amount: 150000,
    dueDate: '2026-11-25',
    status: BILL_STATUS.OVERDUE,
    tenantName: 'Raka Pratama',
    roomNumber: 'A-101',
  },
  {
    id: 'bill-002',
    serviceName: 'Wi-Fi Kecepatan Tinggi',
    periodLabel: 'Oktober 2026',
    amount: 150000,
    dueDate: '2026-10-25',
    status: BILL_STATUS.PAID,
    tenantName: 'Raka Pratama',
    roomNumber: 'A-101',
  },
];

export const DEMO_COMPLAINTS = [
  {
    id: 'cmp-001',
    title: 'AC Kamar A-101 Kurang Dingin',
    description: 'Sejak kemarin malam AC hanya mengeluarkan angin biasa dan tidak dingin.',
    status: COMPLAINT_STATUS.IN_PROGRESS,
    tenantName: 'Raka Pratama',
    roomNumber: 'A-101',
    createdAt: '2026-12-05T20:15:00+07:00',
    notes: [
      {
        id: 'cn-1',
        author: 'Admin Kos',
        note: 'Teknisi AC sudah dijadwalkan datang besok pukul 10.00 WIB untuk cuci & cek freon.',
        isInternal: false,
        createdAt: '2026-12-06T10:15:00+07:00',
      },
      {
        id: 'cn-2',
        author: 'Admin Kos',
        note: 'Catatan internal: konfirmasi garansi unit AC ke vendor lokal sebelum tambah freon.',
        isInternal: true,
        createdAt: '2026-12-06T10:20:00+07:00',
      },
    ],
  },
];

export const DEMO_NOTIFICATIONS = [
  {
    id: 'ntf-1',
    type: 'LEASE_REMINDER_H7',
    title: 'Pengingat Masa Sewa (H-7)',
    message: 'Masa sewa Kamar A-101 akan berakhir pada 12 Des 2026 pukul 23:59 WIB. Perpanjang sebelum tanggal akhir.',
    isRead: false,
    createdAt: '2026-12-06T00:01:00+07:00',
  },
  {
    id: 'ntf-2',
    type: 'BILL_OVERDUE',
    title: 'Tagihan Layanan Terlambat',
    message: 'Tagihan Wi-Fi November 2026 sebesar Rp 150.000 telah melewati jatuh tempo.',
    isRead: false,
    createdAt: '2026-11-26T00:01:00+07:00',
  },
  {
    id: 'ntf-3',
    type: 'IDENTITY_APPROVED',
    title: 'Identitas Disetujui',
    message: 'Dokumen KTP Anda telah diverifikasi oleh Admin. Anda kini dapat menyewa kamar yang tersedia.',
    isRead: true,
    createdAt: '2026-12-02T13:20:00+07:00',
  },
];

export const DEMO_ADMIN_IDENTITIES = [
  {
    id: 'adm-id-1',
    userName: 'Dimas Anggara',
    email: 'dimas@email.com',
    phoneNumber: '081399001122',
    idNumber: '3404120102030004',
    version: 1,
    status: IDENTITY_STATUS.PENDING_VERIFICATION,
    isIdNumberInActiveLease: true,
    isIdNumberFromRiskyAccount: false,
    isOverdueReview: false,
    waitingHours: 5,
    submittedAt: '2026-12-06T16:40:00+07:00',
  },
  {
    id: 'adm-id-2',
    userName: 'Siti Rahma',
    email: 'siti@email.com',
    phoneNumber: '085611223344',
    idNumber: '3471082005010002',
    version: 1,
    status: IDENTITY_STATUS.APPROVED,
    isIdNumberInActiveLease: false,
    isIdNumberFromRiskyAccount: false,
    isOverdueReview: false,
    waitingHours: 0,
    submittedAt: '2026-12-03T09:10:00+07:00',
  },
];

export const DEMO_USERS = [
  {
    id: 'usr-1',
    name: 'Raka Pratama',
    email: 'raka@email.com',
    role: 'USER',
    isActiveTenant: true,
    identityStatus: IDENTITY_STATUS.APPROVED,
    status: 'ACTIVE',
  },
  {
    id: 'usr-2',
    name: 'Siti Rahma',
    email: 'siti@email.com',
    role: 'USER',
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    status: 'ACTIVE',
  },
  {
    id: 'usr-3',
    name: 'Dimas Anggara',
    email: 'dimas@email.com',
    role: 'USER',
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.PENDING_VERIFICATION,
    status: 'ACTIVE',
  },
];

export const DEMO_AUDIT_LOGS = [
  {
    id: 'aud-1',
    createdAt: '2026-12-06T00:00:05+07:00',
    actorName: 'SYSTEM',
    action: 'LEASE_AUTO_ENDED',
    entityType: 'Lease',
    entityId: 'lease-old-9',
    summary: 'Sewa Kamar B-204 berakhir otomatis pukul 00:00 WIB; kamar tetap Terisi menunggu tindakan admin.',
  },
  {
    id: 'aud-2',
    createdAt: '2026-12-05T19:30:02+07:00',
    actorName: 'Raka Pratama',
    action: 'PAYMENT_SUBMITTED',
    entityType: 'PaymentTransaction',
    entityId: 'pay-001',
    summary: 'Pengiriman simulasi pembayaran sewa awal Kamar A-102 (6 bulan) dan penguncian kamar atomik.',
  },
  {
    id: 'aud-3',
    createdAt: '2026-12-02T13:20:00+07:00',
    actorName: 'Admin Kos',
    action: 'IDENTITY_APPROVED',
    entityType: 'IdentityDocument',
    entityId: 'id-v2',
    summary: 'Verifikasi identitas Raka Pratama (v2) disetujui.',
  },
];
