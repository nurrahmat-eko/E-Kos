// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/context/AuthContext';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { PortalDashboardPage } from '@/pages/prospective-tenant/PortalDashboardPage';
import { ReceiptPage } from '@/pages/tenant/ReceiptPage';
import { CheckoutRoomPage } from '@/pages/prospective-tenant/CheckoutRoomPage';
import { IdentityVerificationPage } from '@/pages/prospective-tenant/IdentityVerificationPage';
import { NotificationsPage } from '@/pages/tenant/NotificationsPage';
import { IDENTITY_STATUS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';
import * as paymentsApi from '@/features/payments/payments.api';
import * as roomsApi from '@/features/rooms/rooms.api';
import * as identitiesApi from '@/features/identities/identities.api';
import * as notificationsApi from '@/features/notifications/notifications.api';
import * as billsApi from '@/features/bills/bills.api';
import * as leasesApi from '@/features/leases/leases.api';
import * as complaintsApi from '@/features/complaints/complaints.api';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderPortal(ui, { auth = {}, initialEntry = '/', routePath = '/', queryClient } = {}) {
  const qc = queryClient || new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue = {
    user: { id: 'u1', name: 'Raka Pratama', role: USER_ROLE.USER },
    isAuthenticated: true,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    mustChangePassword: false,
    isLoading: false,
    refreshSession: vi.fn(),
    ...auth,
  };

  return {
    queryClient: qc,
    ...render(
      <QueryClientProvider client={qc}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path={routePath} element={ui} />
              <Route path="/rooms" element={<div>Rak Kunci</div>} />
              <Route path="/portal/payments/:id/receipt" element={<div>Kwitansi Target</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    ),
  };
}

describe('Halaman Portal Penyewa (Tahap 3)', () => {
  it('ReceiptPage menampilkan summary.room.roomNumber dan summary.service nested', async () => {
    vi.spyOn(paymentsApi, 'getPaymentReceipt').mockResolvedValueOnce({
      receiptNumber: 'RCP-001',
      transactionCode: 'TRX-001',
      status: 'APPROVED',
      type: 'SERVICE_BILL',
      amount: 100000,
      isSimulation: true,
      recordedAtWIB: '24 Des 2026, 10:00',
      summary: {
        room: { roomNumber: 'A2' },
        durationMonths: 6,
        service: { name: 'Laundry Bulanan', periodLabel: 'Desember 2026' },
      },
    });

    renderPortal(<ReceiptPage />, {
      initialEntry: '/portal/payments/p1/receipt',
      routePath: '/portal/payments/:id/receipt',
    });

    await waitFor(() => {
      expect(screen.getByText(/Kamar A2 · 6 Bulan/)).toBeTruthy();
      expect(screen.getByText(/Laundry Bulanan \(Desember 2026\)/)).toBeTruthy();
    });
  });

  it('CheckoutRoomPage menangani 409 ROOM_UNAVAILABLE dengan ErrorState & invalidasi katalog', async () => {
    vi.spyOn(roomsApi, 'getPublicRoom').mockResolvedValueOnce({
      id: 'r1',
      roomNumber: 'A1',
      status: ROOM_STATUS.AVAILABLE,
      monthlyPrice: 1200000,
      discounts: [],
      roomType: { name: 'Standar' },
    });
    vi.spyOn(roomsApi, 'getLatestHouseRule').mockResolvedValueOnce({
      version: 1,
      content: 'Peraturan kos uji.',
    });
    vi.spyOn(paymentsApi, 'submitInitialRentPayment').mockRejectedValueOnce({
      response: {
        status: 409,
        data: { error: { code: 'ROOM_UNAVAILABLE', message: 'Kamar baru saja diambil orang lain.' } },
      },
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');

    const { container } = renderPortal(<CheckoutRoomPage />, {
      queryClient: qc,
      initialEntry: '/portal/checkout/r1',
      routePath: '/portal/checkout/:roomId',
    });

    await waitFor(() => {
      expect(screen.getByRole('checkbox')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('checkbox'));
    const fileInput = container.querySelector('input[type="file"]');
    const validFile = new File(['dummy'], 'bukti.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim Pembayaran Simulasi' }));

    await waitFor(() => {
      expect(screen.getByText('Kamar baru saja diambil')).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Pilih Kamar Lain' })).toBeTruthy();
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['public', 'rooms'] });
  });

  it('IdentityVerificationPage menampilkan catatan penenang penyewa aktif & validasi per field', async () => {
    vi.spyOn(identitiesApi, 'getMyIdentity').mockResolvedValueOnce({
      status: IDENTITY_STATUS.NEEDS_REVISION,
      current: { reason: 'Foto blur', fixInstruction: 'Unggah ulang lebih jelas.' },
      history: [],
    });

    renderPortal(<IdentityVerificationPage />, {
      auth: { isActiveTenant: true, identityStatus: IDENTITY_STATUS.NEEDS_REVISION },
      initialEntry: '/portal/identity',
      routePath: '/portal/identity',
    });

    await waitFor(() => {
      expect(
        screen.getByText('Masa sewa aktif Anda tidak terganggu selama proses pembaruan identitas.')
      ).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Nama Lengkap Sesuai KTP'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('Nomor Telepon / WhatsApp'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Nomor Identitas (NIK / KTP)'), { target: { value: '!!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim Dokumen Identitas' }));

    await waitFor(() => {
      expect(screen.getByText('Nama lengkap minimal 2 karakter.')).toBeTruthy();
      expect(screen.getByText('Nomor telepon minimal 8 karakter.')).toBeTruthy();
      expect(screen.getByText('Nomor identitas minimal 6 karakter.')).toBeTruthy();
    });
  });

  it('NotificationsPage merender tombol aksesibel dan menavigasi ke halaman terkait saat diklik', async () => {
    vi.spyOn(notificationsApi, 'listMyNotifications').mockResolvedValueOnce({
      items: [
        {
          id: 'n1',
          type: 'PAYMENT_APPROVED',
          title: 'Pembayaran disetujui',
          message: 'Sewa kamar A2 aktif.',
          referenceId: 'p1',
          isRead: false,
          createdAt: '2026-12-24T03:00:00Z',
        },
      ],
      meta: null,
    });
    const markSpy = vi.spyOn(notificationsApi, 'markNotificationRead').mockResolvedValueOnce({});

    renderPortal(<NotificationsPage />, {
      initialEntry: '/portal/notifications',
      routePath: '/portal/notifications',
    });

    const btn = await screen.findByRole('button', { name: /Pembayaran disetujui/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(markSpy).toHaveBeenCalledTimes(1);
      expect(markSpy.mock.calls[0][0]).toBe('n1');
      expect(screen.getByText('Kwitansi Target')).toBeTruthy();
    });
  });

  it('PortalLayout & PortalDashboardPage merender gaya P-Beranda untuk Penyewa Aktif', async () => {
    vi.spyOn(billsApi, 'listMyBills').mockResolvedValueOnce({
      items: [
        {
          id: 'b1',
          status: 'UNPAID',
          amount: 50000,
          dueDate: '2026-12-28',
          periodLabel: 'Desember 2026',
        },
      ],
      meta: null,
    });
    vi.spyOn(notificationsApi, 'listMyNotifications').mockResolvedValueOnce({
      items: [
        {
          id: 'n1',
          title: 'Pembayaran disetujui',
          message: 'Sewa awal kamar A1.',
          isRead: false,
        },
      ],
      meta: null,
    });
    vi.spyOn(leasesApi, 'getMyLeases').mockResolvedValueOnce({
      active: {
        id: 'l1',
        status: 'ACTIVE',
        room: { roomNumber: 'A1', roomType: { name: 'Standar' } },
      },
      history: [],
    });
    vi.spyOn(complaintsApi, 'listMyComplaints').mockResolvedValueOnce({
      items: [{ id: 'c1', status: 'SUBMITTED' }],
      meta: null,
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <AuthContext.Provider
          value={{
            user: { id: 'u1', name: 'Raka Pratama', email: 'raka@ekos.local', role: USER_ROLE.USER },
            isAuthenticated: true,
            isActiveTenant: true,
            identityStatus: IDENTITY_STATUS.APPROVED,
            activeLease: {
              id: 'l1',
              roomNumber: 'A1',
              startDate: '2026-12-01',
              endDate: '2027-06-30',
              status: 'ACTIVE',
              isManual: false,
            },
            unreadNotificationsCount: 2,
            mustChangePassword: false,
            isLoading: false,
            logout: vi.fn(),
          }}
        >
          <MemoryRouter initialEntries={['/portal']}>
            <Routes>
              <Route element={<PortalLayout />}>
                <Route path="/portal" element={<PortalDashboardPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Halo, Raka' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Notifikasi (2 belum dibaca)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Menu akun' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Keluar' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Kuncimu')).toBeTruthy();
    expect(screen.getByText('A1')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Perpanjang sewa' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText(/Tipe Standar/)).toBeTruthy();
      expect(screen.getByText('Perlu dibayar')).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Bayar tagihan' })).toBeTruthy();
      expect(screen.getByText('pengaduan diproses')).toBeTruthy();
      expect(screen.getByRole('link', { name: /1\s*pengaduan diproses/i })).toBeTruthy();
      expect(screen.getByText('Aturan')).toBeTruthy();
      expect(screen.getByText('Pembayaran disetujui')).toBeTruthy();
    });

    const bottomNav = screen.getByRole('navigation', { name: 'Navigasi bawah portal' });
    expect(bottomNav.textContent).toContain('Beranda');
    expect(bottomNav.textContent).toContain('Sewa');
    expect(bottomNav.textContent).toContain('Tagihan');
    expect(bottomNav.textContent).toContain('Lapor');
  });

  it('PortalLayout & PortalDashboardPage menyembunyikan aksi penyewa aktif untuk Calon Penyewa', async () => {
    vi.spyOn(billsApi, 'listMyBills').mockResolvedValueOnce({ items: [], meta: null });
    vi.spyOn(notificationsApi, 'listMyNotifications').mockResolvedValueOnce({ items: [], meta: null });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <AuthContext.Provider
          value={{
            user: { id: 'u2', name: 'Siti Rahma', email: 'siti@ekos.local', role: USER_ROLE.USER },
            isAuthenticated: true,
            isActiveTenant: false,
            identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
            activeLease: null,
            unreadNotificationsCount: 0,
            mustChangePassword: false,
            isLoading: false,
            logout: vi.fn(),
          }}
        >
          <MemoryRouter initialEntries={['/portal']}>
            <Routes>
              <Route element={<PortalLayout />}>
                <Route path="/portal" element={<PortalDashboardPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Halo, Siti' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Perpanjang sewa' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Lengkapi identitas' })).toBeTruthy();

    const bottomNav = screen.getByRole('navigation', { name: 'Navigasi bawah portal' });
    expect(bottomNav.textContent).toContain('Beranda');
    expect(bottomNav.textContent).toContain('Identitas');
    expect(bottomNav.textContent).toContain('Transaksi');
    expect(bottomNav.textContent).toContain('Sewa');
    expect(bottomNav.textContent).not.toContain('Kamar');
    expect(bottomNav.textContent).not.toContain('Lapor');
  });
});
