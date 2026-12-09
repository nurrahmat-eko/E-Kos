import { describe, expect, it } from 'vitest';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { maskAccountNumber } from '@/utils/date.util';
import { MAX_FILE_SIZE_BYTES, validateUploadFile } from '@/utils/validation.util';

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
});
