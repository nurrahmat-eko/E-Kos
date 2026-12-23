// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/context/AuthContext';
import { parseHouseRuleSections } from '@/utils/houseRules.util';
import { RoomCatalogPage } from '@/pages/public/RoomCatalogPage';
import { RoomDetailPage } from '@/pages/public/RoomDetailPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { IDENTITY_STATUS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';
import * as roomsApi from '@/features/rooms/rooms.api';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderWithProviders(ui, { auth = {}, initialEntry = '/' , routePath = '/' } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue = {
    user: null,
    isAuthenticated: false,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
    mustChangePassword: false,
    isLoading: false,
    register: vi.fn(),
    login: vi.fn(),
    ...auth,
  };

  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path={routePath} element={ui} />
            <Route path="/rooms/:id" element={<div>Room Detail</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('parseHouseRuleSections', () => {
  it('memecah teks berjudul jelas menjadi bagian catatan tanpa mengarang kategori', () => {
    const sections = parseHouseRuleSections(
      'Jam Malam\nGerbang ditutup pukul 23.00 WIB.\n\nTamu\nTamu wajib lapor pengelola.'
    );
    expect(sections).toEqual([
      { title: 'Jam Malam', body: 'Gerbang ditutup pukul 23.00 WIB.' },
      { title: 'Tamu', body: 'Tamu wajib lapor pengelola.' },
    ]);
  });

  it('mengembalikan array kosong untuk teks polos tanpa judul agar tampil utuh', () => {
    const sections = parseHouseRuleSections(
      'Penghuni wajib menjaga kebersihan kamar dan area bersama setiap hari tanpa terkecuali.'
    );
    expect(sections).toEqual([]);
  });
});

describe('Halaman Publik & Auth Rak Kunci', () => {
  it('RoomCatalogPage menampilkan rak kunci, memperbarui ringkasan, dan fallback pilihan saat filter berubah', async () => {
    vi.spyOn(roomsApi, 'listPublicRooms').mockResolvedValueOnce({
      items: [
        { id: 'r1', roomNumber: 'A1', status: ROOM_STATUS.OCCUPIED, monthlyPrice: 1200000, roomType: { name: 'Standar' } },
        { id: 'r2', roomNumber: 'A2', status: ROOM_STATUS.AVAILABLE, monthlyPrice: 1500000, roomType: { name: 'Premium' } },
      ],
      meta: null,
    });

    renderWithProviders(<RoomCatalogPage />, { initialEntry: '/rooms', routePath: '/rooms' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /A1.*Terisi/i })).toBeTruthy();
    });

    // Awalnya kamar pertama (A1) terpilih
    expect(screen.getByText('Kamar A1')).toBeTruthy();

    // Filter "Tersedia saja" menyembunyikan A1 → otomatis memilih A2
    fireEvent.click(screen.getByRole('button', { name: 'Tersedia saja' }));
    expect(screen.queryByRole('button', { name: /A1/i })).toBeNull();
    expect(screen.getByText('Kamar A2')).toBeTruthy();
    expect(screen.getByRole('button', { name: /A2.*Tersedia/i }).getAttribute('aria-pressed')).toBe('true');
  });

  it('RoomDetailPage default 6 bulan, ganti 1/6/12 menghitung total akurat, dan CTA sesuai peran', async () => {
    vi.spyOn(roomsApi, 'getPublicRoom').mockResolvedValue({
      id: 'r1',
      roomNumber: 'A1',
      status: ROOM_STATUS.AVAILABLE,
      monthlyPrice: 1200000,
      photos: [],
      roomType: { name: 'Standar', description: 'Kamar nyaman.', facilities: ['Wi-Fi'] },
      discounts: [
        { durationMonths: 6, discountPercent: 5 },
        { durationMonths: 12, discountPercent: 10 },
      ],
      priceSimulation: [
        { durationMonths: 1, monthlyPrice: 1200000, discountPercent: 0, total: 1200000 },
        { durationMonths: 6, monthlyPrice: 1200000, discountPercent: 5, total: 6840000 },
        { durationMonths: 12, monthlyPrice: 1200000, discountPercent: 10, total: 12960000 },
      ],
    });

    renderWithProviders(<RoomDetailPage />, {
      initialEntry: '/rooms/r1',
      routePath: '/rooms/:id',
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Kamar A1' })).toBeTruthy();
    });

    expect(screen.getByText('Rp6.840.000')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Masuk untuk Menyewa' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /12 bulan/i }));
    expect(screen.getByRole('button', { name: /12 bulan/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Rp12.960.000')).toBeTruthy();

    cleanup();

    renderWithProviders(<RoomDetailPage />, {
      auth: { user: { role: USER_ROLE.ADMIN }, isAuthenticated: true },
      initialEntry: '/rooms/r1',
      routePath: '/rooms/:id',
    });

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Kelola kamar' })).toBeTruthy();
    });
  });

  it('RegisterPage memvalidasi Nama wajib, Email valid, dan Password minimal 8 karakter per field', async () => {
    renderWithProviders(<RegisterPage />, { initialEntry: '/register', routePath: '/register' });

    fireEvent.change(screen.getByLabelText('Nama lengkap'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bukan-email' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buat akun' }));

    await waitFor(() => {
      expect(screen.getByText('Nama minimal 2 karakter.')).toBeTruthy();
      expect(screen.getByText('Format email tidak valid.')).toBeTruthy();
      expect(screen.getByText('Password minimal 8 karakter.')).toBeTruthy();
    });
  });
});
