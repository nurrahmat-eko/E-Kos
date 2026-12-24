import { describe, expect, it } from 'vitest';
import {
  calculateEffectiveMonthlyPrice,
  calculateTotalRent,
  formatIDR,
} from '@/utils/currency.util';
import {
  addCalendarMonths,
  getDaysRemaining,
  getLeaseProgressPercent,
  getTodayWIB,
  maskAccountNumber,
} from '@/utils/date.util';
import { MAX_FILE_SIZE_BYTES, validateUploadFile } from '@/utils/validation.util';

describe('E-Kos Frontend Core Utilities', () => {
  it('menghitung total sewa dengan pembulatan round half-up (1/6/12 bulan)', () => {
    expect(calculateTotalRent(1200000, 1, 0).total).toBe(1200000);
    expect(calculateTotalRent(1200000, 6, 5).total).toBe(6840000);
    expect(calculateTotalRent(1200000, 12, 10).total).toBe(12960000);

    const res = calculateTotalRent(1650000, 6, 5);
    expect(res.subtotal).toBe(9900000);
    expect(res.total).toBe(9405000);

    // Uji pecahan tepat 0.5 dibulatkan ke atas
    const halfUp = calculateTotalRent(101, 1, 50); // 50.5 -> 51
    expect(halfUp.total).toBe(51);
  });

  it('menghitung harga rata-rata per bulan (informasional)', () => {
    expect(calculateEffectiveMonthlyPrice(1200000, 12, 10)).toBe(1080000);
    expect(calculateEffectiveMonthlyPrice(1200000, 6, 5)).toBe(1140000);
    expect(calculateEffectiveMonthlyPrice(1200000, 0, 0)).toBe(0);
  });

  it('memformat Rupiah penuh tanpa spasi dan tanpa singkatan', () => {
    expect(formatIDR(1080000)).toBe('Rp1.080.000');
    expect(formatIDR(1650000)).toBe('Rp1.650.000');
    expect(formatIDR(0)).toBe('Rp0');
    expect(formatIDR(-50000)).toBe('-Rp50.000');
  });

  it('menghitung tanggal hari ini dan sisa hari berbasis batas 23:59:59 WIB', () => {
    // 2026-12-22 18:00 UTC === 2026-12-23 01:00 WIB
    expect(getTodayWIB(new Date('2026-12-22T18:00:00Z'))).toBe('2026-12-23');

    // Pada 2026-12-23 12:00 WIB (05:00 UTC), endDate '2026-12-23' masih sisa 1 hari penuh
    expect(getDaysRemaining('2026-12-23', new Date('2026-12-23T05:00:00Z'))).toBe(1);
    // Setelah 2026-12-23 23:59:59 WIB (17:00 UTC), sisa hari menjadi 0
    expect(getDaysRemaining('2026-12-23', new Date('2026-12-23T17:00:00Z'))).toBe(0);
  });

  it('menambah bulan kalender penuh dan menghitung progres sewa dengan benar', () => {
    expect(addCalendarMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addCalendarMonths('2026-11-01', 6)).toBe('2027-05-01');
    expect(getLeaseProgressPercent('2026-12-01', '2026-12-11', new Date('2026-12-06T12:00:00+07:00'))).toBe(50);
    expect(getLeaseProgressPercent('2026-12-01', '2026-12-11', new Date('2026-11-01T00:00:00+07:00'))).toBe(0);
    expect(getLeaseProgressPercent('2026-12-01', '2026-12-11', new Date('2026-12-20T00:00:00+07:00'))).toBe(100);
  });

  it('melakukan masking nomor rekening refund', () => {
    expect(maskAccountNumber('8820194821')).toBe('******4821');
    expect(maskAccountNumber('1234')).toBe('1234');
  });

  it('memvalidasi tipe MIME dan batas ukuran 5 MB', () => {
    const validPdf = { type: 'application/pdf', size: 1024 * 500 };
    expect(validateUploadFile(validPdf, { allowPdf: true }).valid).toBe(true);
    expect(validateUploadFile(validPdf, { allowPdf: false }).valid).toBe(false);

    const tooLarge = { type: 'image/jpeg', size: MAX_FILE_SIZE_BYTES + 1 };
    expect(validateUploadFile(tooLarge).valid).toBe(false);
  });
});
