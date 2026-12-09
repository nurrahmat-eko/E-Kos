export const USER_ROLE = {
  ADMIN: 'ADMIN',
  USER: 'USER',
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export const IDENTITY_STATUS = {
  NOT_UPLOADED: 'NOT_UPLOADED',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  NEEDS_REVISION: 'NEEDS_REVISION',
  APPROVED: 'APPROVED',
  REJECTED_FINAL: 'REJECTED_FINAL',
};

export const ROOM_STATUS = {
  AVAILABLE: 'AVAILABLE',
  LOCKED: 'LOCKED',
  OCCUPIED: 'OCCUPIED',
  MAINTENANCE: 'MAINTENANCE',
};

export const LEASE_STATUS = {
  ACTIVE: 'ACTIVE',
  ENDED: 'ENDED',
  CANCELLED: 'CANCELLED',
};

export const PAYMENT_TYPE = {
  INITIAL_RENT: 'INITIAL_RENT',
  RENEWAL: 'RENEWAL',
  SERVICE_BILL: 'SERVICE_BILL',
};

export const PAYMENT_METHOD = {
  TRANSFER_BANK: 'TRANSFER_BANK',
  EWALLET: 'EWALLET',
};

export const PAYMENT_STATUS = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
};

export const REFUND_DESTINATION_TYPE = {
  BANK: 'BANK',
  EWALLET: 'EWALLET',
};

export const REFUND_STATUS = {
  PENDING_REVIEW: 'PENDING_REVIEW',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
};

export const BILL_STATUS = {
  UNPAID: 'UNPAID',
  OVERDUE: 'OVERDUE',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
};

export const COMPLAINT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
};

export const RENTAL_DURATIONS = [1, 6, 12];

export const PAYMENT_REJECTION_REASONS = [
  'Bukti tidak terbaca',
  'Nominal tidak sesuai',
  'Bukti tidak valid',
];

export const STATUS_META = {
  // Account
  ACTIVE: { label: 'Aktif', variant: 'success' },
  INACTIVE: { label: 'Nonaktif', variant: 'danger' },

  // Identity
  NOT_UPLOADED: { label: 'Belum Diunggah', variant: 'neutral' },
  PENDING_VERIFICATION: { label: 'Menunggu Verifikasi', variant: 'warning' },
  NEEDS_REVISION: { label: 'Perlu Perbaikan', variant: 'warning' },
  APPROVED: { label: 'Disetujui', variant: 'success' },
  REJECTED_FINAL: { label: 'Ditolak Final', variant: 'danger' },

  // Room
  AVAILABLE: { label: 'Tersedia', variant: 'success' },
  LOCKED: { label: 'Terkunci', variant: 'warning' },
  OCCUPIED: { label: 'Terisi', variant: 'info' },
  MAINTENANCE: { label: 'Dalam Perawatan', variant: 'neutral' },

  // Lease
  ENDED: { label: 'Berakhir', variant: 'neutral' },
  CANCELLED: { label: 'Dibatalkan', variant: 'danger' },

  // Payment
  REJECTED: { label: 'Ditolak', variant: 'danger' },
  INITIAL_RENT: { label: 'Sewa Awal', variant: 'info' },
  RENEWAL: { label: 'Perpanjangan', variant: 'info' },
  SERVICE_BILL: { label: 'Tagihan Layanan', variant: 'neutral' },
  TRANSFER_BANK: { label: 'Transfer Bank (Simulasi)', variant: 'neutral' },
  EWALLET: { label: 'Dompet Digital (Simulasi)', variant: 'neutral' },

  // Refund
  PENDING_REVIEW: { label: 'Menunggu Tinjauan', variant: 'warning' },
  UNDER_REVIEW: { label: 'Sedang Ditinjau', variant: 'info' },
  COMPLETED: { label: 'Selesai', variant: 'success' },

  // Bill
  UNPAID: { label: 'Belum Dibayar', variant: 'warning' },
  OVERDUE: { label: 'Terlambat', variant: 'danger' },
  PAID: { label: 'Lunas', variant: 'success' },

  // Complaint
  SUBMITTED: { label: 'Diajukan', variant: 'info' },
  IN_PROGRESS: { label: 'Diproses', variant: 'warning' },
  RESOLVED: { label: 'Selesai', variant: 'success' },
};
