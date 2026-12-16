import { describe, expect, it } from 'vitest';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { maskAccountNumber } from '@/utils/date.util';
import { MAX_FILE_SIZE_BYTES, validateUploadFile } from '@/utils/validation.util';
import { formatAuditAction, formatAuditMetadata } from '@/utils/audit.util';

describe('E-Kos Frontend Core Utilities', () => {
  it('menghitung total sewa dengan pembulatan round half-up (BR-03)', () => {
    const res = calculateTotalRent(1650000, 6, 5);
    expect(res.subtotal).toBe(9900000);
    expect(res.total).toBe(9405000);

    // Uji pecahan tepat 0.5 dibulatkan ke atas
    const halfUp = calculateTotalRent(101, 1, 50); // 50.5 -> 51
    expect(halfUp.total).toBe(51);
  });

  it('memformat Rupiah tanpa desimal', () => {
    expect(formatIDR(1650000)).toContain('1.650.000');
  });

  it('melakukan masking nomor rekening refund (NFR-02)', () => {
    expect(maskAccountNumber('8820194821')).toBe('******4821');
    expect(maskAccountNumber('1234')).toBe('1234');
  });

  it('memvalidasi tipe MIME dan batas ukuran 5 MB (BR-05)', () => {
    const validPdf = { type: 'application/pdf', size: 1024 * 500 };
    expect(validateUploadFile(validPdf, { allowPdf: true }).valid).toBe(true);
    expect(validateUploadFile(validPdf, { allowPdf: false }).valid).toBe(false);

    const tooLarge = { type: 'image/jpeg', size: MAX_FILE_SIZE_BYTES + 1 };
    expect(validateUploadFile(tooLarge).valid).toBe(false);
  });

  it('menerjemahkan kode aksi Audit Log menjadi label bahasa Indonesia', () => {
    expect(formatAuditAction('COMPLAINT_STATUS_CHANGED')).toBe('Status Pengaduan Diubah');
    expect(formatAuditAction('BILL_CREATED')).toBe('Tagihan Dibuat');
    expect(formatAuditAction('PAYMENT_APPROVED')).toBe('Pembayaran Disetujui');
    expect(formatAuditAction('CUSTOM_ACTION_TEST')).toBe('Custom Action Test');
  });

  it('memformat metadata Audit Log menjadi teks biasa tanpa UUID mentah', () => {
    const complaintText = formatAuditMetadata({
      to: 'RESOLVED',
      from: 'IN_PROGRESS',
      userId: '432022f2-1b7d-4b0b-b5c8-9ab31635286c',
      noteAdded: true,
      noteIsInternal: false,
    });
    expect(complaintText).toContain('Status: Diproses → Selesai');
    expect(complaintText).toContain('Dengan catatan');
    expect(complaintText).not.toContain('432022f2');
    expect(complaintText).not.toContain('noteIsInternal');

    const billText = formatAuditMetadata({
      amount: 120000,
      userId: '432022f2-1b7d-4b0b-b5c8-9ab31635286c',
      dueDate: '2026-12-23',
      leaseId: 'aa2848ef-d4a9-45b2-bc08-fd5829d4472b',
      service: 'Wi-Fi',
      periodLabel: 'Bulan berjalan',
    });
    expect(billText).toContain('Nominal: Rp');
    expect(billText).toContain('120.000');
    expect(billText).toContain('Layanan: Wi-Fi');
    expect(billText).toContain('Periode: Bulan berjalan');
    expect(billText).toContain('Jatuh tempo:');
    expect(billText).not.toContain('aa2848ef');

    const paymentText = formatAuditMetadata({
      type: 'SERVICE_BILL',
      amount: 120000,
      userId: '432022f2-1b7d-4b0b-b5c8-9ab31635286c',
      leaseId: 'aa2848ef-d4a9-45b2-bc08-fd5829d4472b',
    });
    expect(paymentText).toContain('Jenis: Tagihan Layanan');
    expect(paymentText).toContain('120.000');
  });
});
