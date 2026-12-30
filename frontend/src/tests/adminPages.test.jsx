// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Route, Routes, MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/context/AuthContext';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminPricingPage } from '@/pages/admin/AdminPricingPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminHouseRulesPage } from '@/pages/admin/AdminHouseRulesPage';
import { AdminRoomsPage } from '@/pages/admin/AdminRoomsPage';
import { AdminRefundsPage } from '@/pages/admin/AdminRefundsPage';
import * as dashboardApi from '@/features/dashboard/dashboard.api';
import * as roomsApi from '@/features/rooms/rooms.api';
import * as refundsApi from '@/features/refunds/refunds.api';
import { REFUND_STATUS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderAdmin(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Halaman Portal Admin (Tahap 4)', () => {
  it('AdminReportsPage menampilkan label status Bahasa Indonesia pada dropdown', async () => {
    vi.spyOn(dashboardApi, 'getAdminReports').mockResolvedValue([]);
    renderAdmin(<AdminReportsPage />);

    fireEvent.change(screen.getByLabelText('Jenis Laporan'), { target: { value: 'transactions' } });
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Menunggu Verifikasi' })).toBeTruthy();
      expect(screen.queryByRole('option', { name: 'PENDING_VERIFICATION' })).toBeNull();
    });
  });

  it('AdminHouseRulesPage mengizinkan textarea dikosongkan tanpa kembali ke teks lama', async () => {
    vi.spyOn(roomsApi, 'getLatestHouseRule').mockResolvedValueOnce({
      version: 2,
      content: 'Aturan lama versi 2',
      createdAt: '2026-12-24T00:00:00Z',
    });

    renderAdmin(<AdminHouseRulesPage />);

    const textarea = await screen.findByDisplayValue('Aturan lama versi 2');
    fireEvent.change(textarea, { target: { value: '' } });
    expect(textarea.value).toBe('');
  });

  it('AdminRoomsPage mengizinkan perubahan kamar OCCUPIED menjadi AVAILABLE', async () => {
    vi.spyOn(roomsApi, 'listPublicRooms').mockResolvedValueOnce({
      items: [
        { id: 'r2', roomNumber: 'A2', status: ROOM_STATUS.OCCUPIED, monthlyPrice: 1200000, photos: [], roomType: { id: 't1', name: 'Standar' } },
      ],
      meta: { page: 1, limit: 20, total: 1 },
    });
    vi.spyOn(roomsApi, 'listAdminRoomTypes').mockResolvedValueOnce({ items: [{ id: 't1', name: 'Standar' }], meta: null });
    const updateSpy = vi.spyOn(roomsApi, 'updateRoom').mockResolvedValueOnce({});

    renderAdmin(<AdminRoomsPage />);

    const select = await screen.findByLabelText('Ubah status kamar A2');
    expect(select.value).toBe(ROOM_STATUS.OCCUPIED);
    fireEvent.change(select, { target: { value: ROOM_STATUS.AVAILABLE } });

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('r2', { status: ROOM_STATUS.AVAILABLE });
    });
  });

  it('AdminRefundsPage menampilkan ConfirmDialog sebelum menyetujui refund', async () => {
    vi.spyOn(refundsApi, 'listAdminRefunds').mockResolvedValueOnce({
      items: [
        {
          id: 'ref1',
          transactionCode: 'TRX-001',
          user: { name: 'Raka' },
          attemptNumber: 1,
          amount: 1200000,
          status: REFUND_STATUS.PENDING_REVIEW,
          destinationType: 'BANK',
          destinationNumber: '******4821',
          submittedAt: '2026-12-24T00:00:00Z',
        },
      ],
      meta: null,
    });
    vi.spyOn(refundsApi, 'getAdminRefundDetail').mockResolvedValueOnce({
      id: 'ref1',
      status: REFUND_STATUS.PENDING_REVIEW,
      reason: 'Pindah tugas kerja mendadak.',
      destinationType: 'BANK',
      destinationNumber: '8820194821',
      destinationAccountName: 'Raka Pratama',
      amount: 1200000,
    });

    renderAdmin(<AdminRefundsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Proses Refund' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Setujui Refund' }));

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Setujui Pengajuan Refund?')).toBeTruthy();
  });

  it('AdminLayout & AdminDashboardPage merender shell A-Dashboard dan panel A-Menu', async () => {
    vi.spyOn(dashboardApi, 'getAdminDashboard').mockResolvedValueOnce({
      activeTenants: 4,
      rooms: { AVAILABLE: 3, OCCUPIED: 8, LOCKED: 1, MAINTENANCE: 0, lockedRooms: [] },
      identityQueue: { pendingVerification: 2, needsRevision: 0, overdueReview: 1 },
      paymentQueue: { total: 3, overdueReview: 1 },
      refundQueue: { total: 1, overdueReview: 0 },
      complaints: { unresolved: 2, submitted: 1, inProgress: 1 },
      bills: { unpaid: 1, overdue: 0 },
      transactionSummary: { period: 'Desember 2026', approvedAmount: 13680000, byType: {} },
      roomsAwaitingAction: [],
      leasesEndingSoon: [],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <AuthContext.Provider
          value={{
            user: { id: 'a1', name: 'Admin Kos', email: 'admin@ekos.local', role: USER_ROLE.ADMIN },
            isAuthenticated: true,
            isLoading: false,
            logout: vi.fn(),
          }}
        >
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Hari ini' })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('Menunggu verifikasi')).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Buka antrean' })).toBeTruthy();
      expect(screen.getByText('kamar tersedia')).toBeTruthy();
      expect(screen.getByText('Pemasukan bulan ini (simulasi)')).toBeTruthy();
    });

    const bottomNav = screen.getByRole('navigation', { name: 'Navigasi bawah admin' });
    expect(bottomNav.textContent).toContain('Ringkas');
    expect(bottomNav.textContent).toContain('Verifikasi');
    expect(bottomNav.textContent).toContain('Kamar');
    expect(bottomNav.textContent).toContain('Menu');

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Buka Laporan & Ekspor' })).toBeTruthy();
  });

  it('AdminPricingPage menerima nominal bulat Rupiah tanpa error stepMismatch HTML5', async () => {
    vi.spyOn(roomsApi, 'listAdminRoomTypes').mockResolvedValueOnce({
      items: [
        { id: 't1', name: 'Standar', rentalPrice: { monthlyPrice: 1200000 } },
        { id: 't2', name: 'Premium', rentalPrice: { monthlyPrice: 1600000 } },
      ],
      meta: null,
    });
    vi.spyOn(roomsApi, 'listPublicRooms').mockResolvedValueOnce({
      items: [
        {
          id: 'r1',
          discounts: [
            { durationMonths: 6, discountPercent: 5 },
            { durationMonths: 12, discountPercent: 10 },
          ],
        },
      ],
      meta: null,
    });

    renderAdmin(<AdminPricingPage />);

    const standarInput = await screen.findByLabelText('Standar / bulan');
    const premiumInput = await screen.findByLabelText('Premium / bulan');

    await waitFor(() => {
      expect(standarInput.value).toBe('1200000');
      expect(premiumInput.value).toBe('1600000');
    });

    expect(standarInput.checkValidity()).toBe(true);
    expect(premiumInput.checkValidity()).toBe(true);
  });
});
