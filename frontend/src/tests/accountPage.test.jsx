// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '@/context/AuthContext';
import { AccountPage } from '@/pages/account/AccountPage';
import { IDENTITY_STATUS, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderAccount(authOverrides = {}) {
  const logout = vi.fn().mockResolvedValue(undefined);
  const authValue = {
    user: { id: 'u1', name: 'Raka Pratama', email: 'raka@ekos.local', role: USER_ROLE.USER },
    isAuthenticated: true,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
    activeLease: null,
    unreadNotificationsCount: 0,
    mustChangePassword: false,
    isLoading: false,
    logout,
    ...authOverrides,
  };

  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[ROUTES.ACCOUNT]}>
        <Routes>
          <Route path={ROUTES.ACCOUNT} element={<AccountPage />} />
          <Route path={ROUTES.HOME} element={<div>Beranda Publik</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

  return { logout: authValue.logout };
}

describe('Halaman Akun Dedikasi (AccountPage)', () => {
  it('menampilkan profil lengkap, status identitas, kamar aktif, dan pintasan Penyewa Aktif', () => {
    renderAccount({
      isActiveTenant: true,
      identityStatus: IDENTITY_STATUS.APPROVED,
      activeLease: {
        id: 'l1',
        roomNumber: 'A1',
        endDate: '2027-06-30',
        status: 'ACTIVE',
      },
      unreadNotificationsCount: 3,
    });

    expect(screen.getByRole('heading', { level: 1, name: 'Akun saya' })).toBeTruthy();
    expect(screen.getByText('Penyewa Aktif')).toBeTruthy();
    expect(screen.getByText('Raka Pratama')).toBeTruthy();
    expect(screen.getByText('raka@ekos.local')).toBeTruthy();
    expect(screen.getByText('Disetujui')).toBeTruthy();
    expect(screen.getByText('Kamar A1')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Buka Portal Penyewa →' }).getAttribute('href')).toBe('/portal');
    expect(screen.getByRole('link', { name: 'Verifikasi Identitas' }).getAttribute('href')).toBe('/portal/identity');
    expect(screen.getByRole('link', { name: 'Masa Sewa' }).getAttribute('href')).toBe('/portal/lease');
    expect(screen.getByRole('link', { name: 'Tagihan & Riwayat' }).getAttribute('href')).toBe('/portal/bills');
    expect(screen.getByRole('link', { name: 'Pengajuan Refund' }).getAttribute('href')).toBe('/portal/refunds');
    const notifLink = screen.getByRole('link', { name: /Notifikasi/i });
    expect(notifLink.getAttribute('href')).toBe('/portal/notifications');
    expect(notifLink.textContent).toContain('3');
    expect(screen.getByRole('link', { name: 'Ganti Kata Sandi' }).getAttribute('href')).toBe('/change-password');
  });

  it('menampilkan pintasan Tagihan & Riwayat ke /portal/payments untuk Calon Penyewa', () => {
    renderAccount({
      isActiveTenant: false,
      identityStatus: IDENTITY_STATUS.PENDING_VERIFICATION,
    });

    expect(screen.getByText('Calon Penyewa')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Buka Portal Penyewa →' }).getAttribute('href')).toBe('/portal');
    expect(screen.getByRole('link', { name: 'Tagihan & Riwayat' }).getAttribute('href')).toBe('/portal/payments');
  });

  it('menampilkan profil dan pintasan khusus Admin tanpa status identitas penyewa', () => {
    renderAccount({
      user: { id: 'a1', name: 'Admin E-Kos', email: 'admin@ekos.local', role: USER_ROLE.ADMIN },
      isActiveTenant: false,
    });

    expect(screen.getByText('Admin')).toBeTruthy();
    expect(screen.getByText('Admin E-Kos')).toBeTruthy();
    expect(screen.queryByText('Status identitas')).toBeNull();
    expect(screen.getByRole('link', { name: 'Buka Dashboard Admin →' }).getAttribute('href')).toBe('/admin');
    expect(screen.getByRole('link', { name: 'Dashboard Operasional' }).getAttribute('href')).toBe('/admin');
    expect(screen.getByRole('link', { name: 'Antrean Verifikasi' }).getAttribute('href')).toBe('/admin/identities');
    expect(screen.getByRole('link', { name: 'Kelola Kamar & Tipe' }).getAttribute('href')).toBe('/admin/rooms');
    expect(screen.getByRole('link', { name: 'Laporan & Ekspor' }).getAttribute('href')).toBe('/admin/reports');
    expect(screen.getByRole('link', { name: 'Ganti Kata Sandi' }).getAttribute('href')).toBe('/change-password');
  });

  it('membuka ConfirmDialog saat klik Keluar lalu logout dan kembali ke beranda', async () => {
    const { logout } = renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Keluar dari akun?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ya, Keluar' }));

    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Beranda Publik')).toBeTruthy();
    });
  });
});
