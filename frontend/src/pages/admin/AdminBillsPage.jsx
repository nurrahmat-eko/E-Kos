import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelAdminBill,
  createAdminBill,
  createAdminService,
  listAdminBills,
  listAdminServices,
  updateAdminService,
} from '@/features/bills/bills.api';
import { listAdminUsers } from '@/features/users/users.api';
import { BILL_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminBillsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('bills');
  const [billStatusFilter, setBillStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState(null);

  // Form buat tagihan
  const [billUserId, setBillUserId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Form batal tagihan
  const [cancelingId, setCancelingId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Form master layanan
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcCycle, setSvcCycle] = useState('Bulanan');
  const [svcMandatory, setSvcMandatory] = useState(false);

  // Edit master layanan
  const [editingSvcId, setEditingSvcId] = useState(null);
  const [editSvcName, setEditSvcName] = useState('');
  const [editSvcPrice, setEditSvcPrice] = useState('');
  const [editSvcCycle, setEditSvcCycle] = useState('');
  const [editSvcMandatory, setEditSvcMandatory] = useState(false);

  const billQueryParams = {
    page,
    limit: 20,
    ...(billStatusFilter !== 'ALL' ? { status: billStatusFilter } : {}),
  };

  const billsQuery = useQuery({
    queryKey: ['admin', 'bills', billQueryParams],
    queryFn: () => listAdminBills(billQueryParams),
  });

  const servicesQuery = useQuery({
    queryKey: ['admin', 'services'],
    queryFn: () => listAdminServices({ page: 1, limit: 100 }),
  });

  const tenantsQuery = useQuery({
    queryKey: ['admin', 'users', { role: 'USER', status: 'ACTIVE' }],
    queryFn: () => listAdminUsers({ role: 'USER', status: 'ACTIVE', page: 1, limit: 100 }),
  });

  const createServiceMutation = useMutation({
    mutationFn: createAdminService,
    onSuccess: async () => {
      setSvcName('');
      setSvcPrice('');
      setSvcMandatory(false);
      setFeedback({ type: 'success', text: 'Layanan tambahan baru berhasil ditambahkan.' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'services'] });
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const updateServiceMutation = useMutation({
    mutationFn: ({ id, body }) => updateAdminService(id, body),
    onSuccess: async () => {
      setEditingSvcId(null);
      setFeedback({ type: 'success', text: 'Data layanan tambahan berhasil diperbarui.' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'services'] });
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const createBillMutation = useMutation({
    mutationFn: createAdminBill,
    onSuccess: async () => {
      setPeriodLabel('');
      setAmount('');
      setDueDate('');
      setFeedback({
        type: 'success',
        text: 'Tagihan baru berhasil dibuat dan notifikasi dikirim ke penyewa.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'bills'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => cancelAdminBill(id, reason),
    onSuccess: async () => {
      setCancelingId(null);
      setCancelReason('');
      setFeedback({ type: 'success', text: 'Tagihan berhasil dibatalkan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'bills'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const bills = billsQuery.data?.items ?? [];
  const services = servicesQuery.data?.items ?? [];
  const activeServices = services.filter((s) => s.isActive !== false);
  const activeTenants = (tenantsQuery.data?.items ?? []).filter((u) => u.hasActiveLease);

  const handleSelectService = (nextServiceId) => {
    const prevService = activeServices.find((s) => s.id === (serviceId || activeServices[0]?.id));
    const nextService = activeServices.find((s) => s.id === nextServiceId);
    setServiceId(nextServiceId);
    if (
      nextService?.defaultPrice &&
      (!amount || Number(amount) === Number(prevService?.defaultPrice))
    ) {
      setAmount(String(nextService.defaultPrice));
    }
  };

  const handleCreateBill = (e) => {
    e.preventDefault();
    setFeedback(null);
    const chosenUser = billUserId || activeTenants[0]?.id;
    const chosenService = serviceId || activeServices[0]?.id;
    if (!chosenUser || !chosenService) {
      setFeedback({
        type: 'danger',
        text: 'Pastikan ada penyewa aktif dan layanan tambahan aktif tersedia.',
      });
      return;
    }
    createBillMutation.mutate({
      userId: chosenUser,
      additionalServiceId: chosenService,
      periodLabel: periodLabel.trim(),
      amount: Number(amount),
      dueDate,
    });
  };

  return (
    <div className="rk-stack">
      <div className="rk-grid-2" role="tablist" aria-label="Tab tagihan dan layanan">
        <Button
          type="button"
          variant={tab === 'bills' ? 'selected' : 'secondary'}
          size="sm"
          block
          aria-pressed={tab === 'bills'}
          onClick={() => setTab('bills')}
        >
          Tagihan ({billsQuery.data?.meta?.total ?? bills.length})
        </Button>
        <Button
          type="button"
          variant={tab === 'services' ? 'selected' : 'secondary'}
          size="sm"
          block
          aria-pressed={tab === 'services'}
          onClick={() => setTab('services')}
        >
          Layanan ({services.length})
        </Button>
      </div>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {tab === 'bills' ? (
        <>
          <Card as="form" className="rk-card--panel" onSubmit={handleCreateBill} style={{ gap: 12 }}>
            <h2 className="rk-h2">Buat Tagihan Baru</h2>
            <div className="rk-grid-auto">
              <label className="rk-field">
                <span className="rk-field-label">Penyewa aktif</span>
                <select
                  className="rk-select"
                  value={billUserId || activeTenants[0]?.id || ''}
                  onChange={(e) => setBillUserId(e.target.value)}
                >
                  {activeTenants.length === 0 ? (
                    <option value="">Tidak ada penyewa aktif</option>
                  ) : (
                    activeTenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Layanan</span>
                <select
                  className="rk-select"
                  value={serviceId || activeServices[0]?.id || ''}
                  onChange={(e) => handleSelectService(e.target.value)}
                >
                  {activeServices.length === 0 ? (
                    <option value="">Belum ada layanan aktif</option>
                  ) : (
                    activeServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatIDR(s.defaultPrice)})
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Periode</span>
                <input
                  className="rk-control"
                  required
                  placeholder="Contoh: Desember 2026"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                />
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Nominal (IDR)</span>
                <input
                  type="number"
                  min={1}
                  className="rk-control tabular"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Jatuh tempo</span>
                <input
                  type="date"
                  className="rk-control"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </label>
            </div>
            <Button type="submit" variant="primary" block loading={createBillMutation.isPending}>
              {createBillMutation.isPending ? 'Membuat...' : '+ Buat Tagihan'}
            </Button>
          </Card>

          <select
            className="rk-select"
            aria-label="Filter status tagihan"
            value={billStatusFilter}
            onChange={(e) => {
              setBillStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Semua Status</option>
            <option value={BILL_STATUS.UNPAID}>Belum Dibayar</option>
            <option value={BILL_STATUS.OVERDUE}>Terlambat</option>
            <option value={BILL_STATUS.PENDING_VERIFICATION}>Menunggu Verifikasi</option>
            <option value={BILL_STATUS.PAID}>Lunas</option>
            <option value={BILL_STATUS.CANCELLED}>Dibatalkan</option>
          </select>

          {cancelingId && (
            <Card className="rk-card--panel" style={{ background: 'var(--color-accent)' }}>
              <strong>Konfirmasi pembatalan tagihan</strong>
              <input
                className="rk-control"
                placeholder="Alasan pembatalan wajib diisi..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <div className="rk-grid-2">
                <Button
                  variant="danger"
                  size="sm"
                  block
                  disabled={!cancelReason.trim() || cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate({ id: cancelingId, reason: cancelReason.trim() })}
                >
                  Konfirmasi Batalkan
                </Button>
                <Button variant="secondary" size="sm" block onClick={() => setCancelingId(null)}>
                  Batal
                </Button>
              </div>
            </Card>
          )}

          {billsQuery.isLoading ? (
            <Skeleton rows={3} mediaHeight={80} />
          ) : billsQuery.isError ? (
            <ErrorState
              message={extractApiError(billsQuery.error).message}
              onRetry={() => billsQuery.refetch()}
            />
          ) : bills.length === 0 ? (
            <EmptyState
              title="Belum ada tagihan"
              description="Tidak ada tagihan layanan pada filter status ini."
            />
          ) : (
            <div className="rk-grid-auto">
              {bills.map((b) => {
                const canCancel =
                  b.status === BILL_STATUS.UNPAID || b.status === BILL_STATUS.OVERDUE;
                return (
                  <Card key={b.id} className="rk-card--panel">
                    <div className="rk-row">
                      <strong>
                        {b.service?.name || 'Layanan'} · {b.periodLabel}
                      </strong>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-muted">
                      {b.user?.name} · jatuh tempo {formatDateWIB(b.dueDate)}
                    </p>
                    <div className="rk-row">
                      <strong className="tabular text-primary">{formatIDR(b.amount)}</strong>
                      {canCancel ? (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setCancelingId(b.id);
                            setCancelReason('');
                          }}
                        >
                          Batalkan
                        </Button>
                      ) : b.status === BILL_STATUS.PENDING_VERIFICATION ? (
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                          Tolak pembayaran dulu
                        </span>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <Pagination meta={billsQuery.data?.meta} onPageChange={setPage} />
        </>
      ) : (
        <>
          <Card
            as="form"
            className="rk-card--panel"
            style={{ gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault();
              setFeedback(null);
              createServiceMutation.mutate({
                name: svcName.trim(),
                defaultPrice: Number(svcPrice),
                billingCycle: svcCycle.trim(),
                isMandatory: svcMandatory,
                isActive: true,
              });
            }}
          >
            <h2 className="rk-h2">Tambah Layanan</h2>
            <div className="rk-grid-auto">
              <label className="rk-field">
                <span className="rk-field-label">Nama layanan</span>
                <input
                  className="rk-control"
                  required
                  placeholder="Contoh: Wi-Fi"
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                />
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Tarif default (IDR)</span>
                <input
                  type="number"
                  min={1}
                  className="rk-control tabular"
                  required
                  value={svcPrice}
                  onChange={(e) => setSvcPrice(e.target.value)}
                />
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Siklus</span>
                <input
                  className="rk-control"
                  required
                  value={svcCycle}
                  onChange={(e) => setSvcCycle(e.target.value)}
                />
              </label>
            </div>
            <label className="rk-checkbox-row">
              <input
                type="checkbox"
                checked={svcMandatory}
                onChange={(e) => setSvcMandatory(e.target.checked)}
              />
              <span>Layanan wajib</span>
            </label>
            <Button type="submit" variant="primary" block loading={createServiceMutation.isPending}>
              + Tambah Layanan
            </Button>
          </Card>

          {servicesQuery.isLoading ? (
            <Skeleton rows={2} mediaHeight={60} />
          ) : servicesQuery.isError ? (
            <ErrorState
              message={extractApiError(servicesQuery.error).message}
              onRetry={() => servicesQuery.refetch()}
            />
          ) : services.length === 0 ? (
            <EmptyState
              title="Belum ada layanan"
              description="Tambahkan master layanan tambahan menggunakan formulir di atas."
            />
          ) : (
            <div className="rk-grid-auto">
              {services.map((s) => (
                <Card key={s.id} className="rk-card--panel">
                  {editingSvcId === s.id ? (
                    <form
                      className="rk-stack-sm"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setFeedback(null);
                        updateServiceMutation.mutate({
                          id: s.id,
                          body: {
                            name: editSvcName.trim(),
                            defaultPrice: Math.round(Number(editSvcPrice)),
                            billingCycle: editSvcCycle.trim(),
                            isMandatory: editSvcMandatory,
                          },
                        });
                      }}
                    >
                      <label className="rk-field">
                        <span className="rk-field-label">Nama layanan</span>
                        <input
                          className="rk-control"
                          required
                          value={editSvcName}
                          onChange={(e) => setEditSvcName(e.target.value)}
                        />
                      </label>
                      <div className="rk-grid-2">
                        <label className="rk-field">
                          <span className="rk-field-label">Tarif default</span>
                          <input
                            type="number"
                            min={1}
                            className="rk-control tabular"
                            required
                            value={editSvcPrice}
                            onChange={(e) => setEditSvcPrice(e.target.value)}
                          />
                        </label>
                        <label className="rk-field">
                          <span className="rk-field-label">Siklus</span>
                          <input
                            className="rk-control"
                            required
                            value={editSvcCycle}
                            onChange={(e) => setEditSvcCycle(e.target.value)}
                          />
                        </label>
                      </div>
                      <label className="rk-checkbox-row">
                        <input
                          type="checkbox"
                          checked={editSvcMandatory}
                          onChange={(e) => setEditSvcMandatory(e.target.checked)}
                        />
                        <span>Layanan wajib</span>
                      </label>
                      <div className="rk-grid-2">
                        <Button type="submit" variant="primary" size="sm" block loading={updateServiceMutation.isPending}>
                          Simpan
                        </Button>
                        <Button variant="secondary" size="sm" block onClick={() => setEditingSvcId(null)}>
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="rk-row">
                        <div className="rk-inline" style={{ gap: 6 }}>
                          <strong>{s.name}</strong>
                          {s.isMandatory && <span className="rk-pill rk-pill--info">Wajib</span>}
                        </div>
                        <StatusBadge status={s.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </div>
                      <p className="text-muted">
                        <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                          {formatIDR(s.defaultPrice)}
                        </strong>{' '}
                        · Siklus {s.billingCycle}
                      </p>
                      <div className="rk-grid-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          block
                          onClick={() => {
                            setFeedback(null);
                            setEditingSvcId(s.id);
                            setEditSvcName(s.name || '');
                            setEditSvcPrice(String(s.defaultPrice || ''));
                            setEditSvcCycle(s.billingCycle || '');
                            setEditSvcMandatory(Boolean(s.isMandatory));
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant={s.isActive ? 'danger' : 'selected'}
                          size="sm"
                          block
                          disabled={updateServiceMutation.isPending}
                          onClick={() => {
                            setFeedback(null);
                            updateServiceMutation.mutate({
                              id: s.id,
                              body: { isActive: !s.isActive },
                            });
                          }}
                        >
                          {s.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                      </div>
                    </>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
