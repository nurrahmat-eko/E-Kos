import { STATUS_META } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';

const ACTION_LABELS = {
  COMPLAINT_STATUS_CHANGED: 'Status Pengaduan Diubah',
  BILL_CREATED: 'Tagihan Dibuat',
  BILL_CANCELLED: 'Tagihan Dibatalkan',
  PAYMENT_SUBMITTED: 'Pembayaran Dikirim',
  PAYMENT_APPROVED: 'Pembayaran Disetujui',
  PAYMENT_REJECTED: 'Pembayaran Ditolak',
  PAYMENT_CANCELLED: 'Pembayaran Dibatalkan',
  IDENTITY_UPLOADED: 'Identitas Diunggah',
  IDENTITY_APPROVED: 'Identitas Disetujui',
  IDENTITY_NEEDS_REVISION: 'Identitas Perlu Perbaikan',
  IDENTITY_REJECTED_FINAL: 'Identitas Ditolak Final',
  LEASE_CREATED: 'Sewa Dibuat',
  LEASE_MANUAL_CREATED: 'Sewa Manual Dibuat',
  LEASE_RENEWED: 'Sewa Diperpanjang',
  LEASE_ENDED: 'Sewa Berakhir',
  REFUND_SUBMITTED: 'Refund Diajukan',
  REFUND_APPROVED: 'Refund Disetujui',
  REFUND_REJECTED: 'Refund Ditolak',
  REFUND_COMPLETED: 'Refund Selesai',
  ROOM_CREATED: 'Kamar Ditambahkan',
  ROOM_UPDATED: 'Kamar Diperbarui',
  ROOM_TYPE_CREATED: 'Tipe Kamar Ditambahkan',
  ROOM_TYPE_UPDATED: 'Tipe Kamar Diperbarui',
  PRICING_UPDATED: 'Harga Diperbarui',
  DISCOUNTS_UPDATED: 'Diskon Diperbarui',
  HOUSE_RULE_PUBLISHED: 'Peraturan Kos Diterbitkan',
  USER_PASSWORD_RESET: 'Sandi Pengguna Direset',
  USER_STATUS_UPDATED: 'Status Akun Diubah',
  USER_REGISTERED: 'Pengguna Terdaftar',
};

const ENTITY_LABELS = {
  User: 'Pengguna',
  Room: 'Kamar',
  RoomType: 'Tipe Kamar',
  RentalPrice: 'Harga Sewa',
  IdentityDocument: 'Identitas',
  PaymentTransaction: 'Pembayaran',
  Lease: 'Masa Sewa',
  RefundRequest: 'Refund',
  ServiceBill: 'Tagihan Layanan',
  Complaint: 'Pengaduan',
  HouseRule: 'Peraturan Kos',
  AdditionalService: 'Layanan Tambahan',
  Discount: 'Diskon',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SKIPPED_ID_KEYS = new Set([
  'userId',
  'leaseId',
  'billId',
  'roomId',
  'roomTypeId',
  'paymentId',
  'refundId',
  'complaintId',
  'actorId',
  'entityId',
]);

function toTitleCaseFromSnake(str) {
  return String(str || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function camelToLabel(key) {
  const spaced = String(key || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function statusLabel(val) {
  return STATUS_META[val]?.label || String(val);
}

export function formatAuditAction(action) {
  if (!action) return '—';
  return ACTION_LABELS[action] || toTitleCaseFromSnake(action);
}

export function formatAuditEntity(entityType) {
  if (!entityType) return '—';
  return ENTITY_LABELS[entityType] || entityType;
}

export function formatAuditMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return '—';
  }

  const parts = [];
  const { from, to } = metadata;

  if (from && to) {
    parts.push(`Status: ${statusLabel(from)} → ${statusLabel(to)}`);
  } else if (from) {
    parts.push(`Status sebelumnya: ${statusLabel(from)}`);
  } else if (to) {
    parts.push(`Status baru: ${statusLabel(to)}`);
  }

  for (const [key, value] of Object.entries(metadata)) {
    if (key === 'from' || key === 'to') continue;
    if (value === null || value === undefined || value === '') continue;

    if (SKIPPED_ID_KEYS.has(key) || (key.endsWith('Id') && typeof value === 'string' && UUID_REGEX.test(value))) {
      continue;
    }

    switch (key) {
      case 'type':
        parts.push(`Jenis: ${statusLabel(value)}`);
        break;
      case 'amount':
      case 'monthlyPrice':
      case 'defaultPrice':
        parts.push(`Nominal: ${typeof value === 'number' ? formatIDR(value) : value}`);
        break;
      case 'service':
      case 'serviceName':
        parts.push(`Layanan: ${value}`);
        break;
      case 'periodLabel':
        parts.push(`Periode: ${value}`);
        break;
      case 'dueDate':
        parts.push(`Jatuh tempo: ${formatDateWIB(value)}`);
        break;
      case 'startDate':
        parts.push(`Mulai: ${formatDateWIB(value)}`);
        break;
      case 'endDate':
        parts.push(`Berakhir: ${formatDateWIB(value)}`);
        break;
      case 'roomNumber':
        parts.push(`Kamar: ${value}`);
        break;
      case 'durationMonths':
        parts.push(`Durasi: ${value} bulan`);
        break;
      case 'cancelReason':
      case 'rejectionReason':
      case 'reason':
        parts.push(`Alasan: ${value}`);
        break;
      case 'previousBillStatus':
        parts.push(`Status tagihan sebelumnya: ${statusLabel(value)}`);
        break;
      case 'noteAdded':
        if (value === true) parts.push('Dengan catatan');
        break;
      case 'noteIsInternal':
        if (value === true) parts.push('Catatan internal');
        break;
      case 'isManual':
        if (value === true) parts.push('Sewa manual');
        break;
      case 'version':
        parts.push(`Versi: v${value}`);
        break;
      default:
        if (typeof value === 'boolean') {
          parts.push(`${camelToLabel(key)}: ${value ? 'Ya' : 'Tidak'}`);
        } else if (typeof value !== 'object') {
          parts.push(`${camelToLabel(key)}: ${value}`);
        }
        break;
    }
  }

  return parts.length > 0 ? parts.join(' · ') : '—';
}
