import { z } from 'zod';

export const identitySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  phoneNumber: z
    .string()
    .trim()
    .min(8, 'Nomor telepon minimal 8 karakter.')
    .max(20, 'Nomor telepon maksimal 20 karakter.')
    .regex(/^[0-9+\-\s()]{8,20}$/, 'Format nomor telepon tidak valid.'),
  idNumber: z
    .string()
    .trim()
    .min(6, 'Nomor identitas minimal 6 karakter.')
    .max(32, 'Nomor identitas maksimal 32 karakter.')
    .regex(/^[A-Za-z0-9]{6,32}$/, 'Nomor identitas hanya boleh huruf dan angka.'),
});

export const refundSchema = z.object({
  paymentTransactionId: z.string().min(1, 'Pilih transaksi sewa yang ingin di-refund.'),
  reason: z
    .string()
    .trim()
    .min(10, 'Alasan pengajuan refund minimal 10 karakter.')
    .max(1000, 'Alasan pengajuan refund maksimal 1000 karakter.'),
  destinationType: z.enum(['BANK', 'EWALLET']),
  destinationNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{6,30}$/, 'Nomor tujuan harus 6–30 digit angka.'),
  destinationAccountName: z
    .string()
    .trim()
    .min(2, 'Nama pemilik rekening minimal 2 karakter.')
    .max(100, 'Nama pemilik rekening maksimal 100 karakter.'),
});

export const complaintSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Judul pengaduan minimal 5 karakter.')
    .max(120, 'Judul pengaduan maksimal 120 karakter.'),
  description: z
    .string()
    .trim()
    .min(5, 'Deskripsi masalah minimal 5 karakter.')
    .max(2000, 'Deskripsi masalah maksimal 2000 karakter.'),
});
