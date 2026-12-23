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

export function AdminBillsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('bills');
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

  const billsQuery = useQuery({
    queryKey: ['admin', 'bills'],
    queryFn: () => listAdminBills({ page: 1, limit: 50 }),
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
      setFeedback({ type: 'success', text: 'Tagihan baru berhasil dibuat dan notifikasi dikirim ke penyewa.' });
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
      setFeedback({ type: 'danger', text: 'Pastikan ada penyewa aktif dan layanan tambahan aktif tersedia.' });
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
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Layanan Tambahan & Tagihan</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Pembatalan tagihan hanya dari status Belum Dibayar atau Terlambat dengan alasan wajib (SRS-8.2).
          </p>
        </div>

        <div className="segmented segmented-2" style={{ width: 250 }}>
          <button type="button" className={`segmented-btn ${tab === 'bills' ? 'active' : ''}`} onClick={() => setTab('bills')}>
            Tagihan ({bills.length})
          </button>
          <button type="button" className={`segmented-btn ${tab === 'services' ? 'active' : ''}`} onClick={() => setTab('services')}>
            Layanan ({services.length})
          </button>
        </div>
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {tab === 'bills' ? (
        <>
          <form className="card stack-sm" onSubmit={handleCreateBill}>
            <h2 style={{ fontSize: '1.05rem' }}>Buat Tagihan Baru (Penyewa Aktif)</h2>
            <div className="grid-3">
              <label className="field">
                <span className="field-label">Penyewa Aktif</span>
                <select className="select" value={billUserId || activeTenants[0]?.id || ''} onChange={(e) => setBillUserId(e.target.value)}>
                  {activeTenants.length === 0 ? (
                    <option value="">Tidak ada penyewa aktif</option>
                  ) : (
                    activeTenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)
                  )}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Layanan</span>
                <select
                  className="select"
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
              <label className="field">
                <span className="field-label">Periode</span>
                <input className="input" required placeholder="Contoh: Desember 2026" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Nominal (IDR)</span>
                <input type="number" min={1} className="input tabular" required value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Jatuh Tempo</span>
                <input type="date" className="input" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
              <div style={{ display: 'flex', alignItems: 'end' }}>
                <button type="submit" className="btn btn-primary btn-block" disabled={createBillMutation.isPending}>
                  {createBillMutation.isPending ? 'Membuat...' : '+ Buat Tagihan'}
                </button>
              </div>
            </div>
          </form>

          {cancelingId && (
            <div className="card alert alert-warning stack-sm">
              <strong>Konfirmasi Pembatalan Tagihan</strong>
              <input
                className="input"
                placeholder="Alasan pembatalan wajib diisi..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <div className="row" style={{ gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  disabled={!cancelReason.trim() || cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate({ id: cancelingId, reason: cancelReason.trim() })}
                >
                  Konfirmasi Batalkan
                </button>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => setCancelingId(null)}>
                  Batal
                </button>
              </div>
            </div>
          )}

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Penyewa</th>
                  <th>Layanan & Periode</th>
                  <th>Nominal</th>
                  <th>Jatuh Tempo</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b) => {
                  const canCancel =
                    b.status === BILL_STATUS.UNPAID || b.status === BILL_STATUS.OVERDUE;
                  return (
                    <tr key={b.id}>
                      <td><strong>{b.user?.name}</strong></td>
                      <td>{b.service?.name || 'Layanan'} · {b.periodLabel}</td>
                      <td className="tabular">{formatIDR(b.amount)}</td>
                      <td>{formatDateWIB(b.dueDate)}</td>
                      <td><StatusBadge status={b.status} /></td>
                      <td>
                        {canCancel ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              setCancelingId(b.id);
                              setCancelReason('');
                            }}
                          >
                            Batalkan
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form
            className="card stack-sm"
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
            <div className="grid-4" style={{ alignItems: 'end' }}>
              <label className="field">
                <span className="field-label">Nama Layanan</span>
                <input className="input" required placeholder="Contoh: Wi-Fi" value={svcName} onChange={(e) => setSvcName(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Tarif Default (IDR)</span>
                <input type="number" min={1} className="input tabular" required value={svcPrice} onChange={(e) => setSvcPrice(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Siklus</span>
                <input className="input" required value={svcCycle} onChange={(e) => setSvcCycle(e.target.value)} />
              </label>
              <button type="submit" className="btn btn-primary btn-block" disabled={createServiceMutation.isPending}>
                + Tambah Layanan
              </button>
            </div>
            <label className="row" style={{ gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
              <input
                type="checkbox"
                checked={svcMandatory}
                onChange={(e) => setSvcMandatory(e.target.checked)}
              />
              <span>Layanan Wajib</span>
            </label>
          </form>

          <div className="grid-2">
            {services.map((s) => (
              <div key={s.id} className="card stack-sm">
                {editingSvcId === s.id ? (
                  <form
                    className="stack-sm"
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
                    <label className="field">
                      <span className="field-label">Nama Layanan</span>
                      <input className="input" required value={editSvcName} onChange={(e) => setEditSvcName(e.target.value)} />
                    </label>
                    <div className="grid-2">
                      <label className="field">
                        <span className="field-label">Tarif Default (IDR)</span>
                        <input type="number" min={1} className="input tabular" required value={editSvcPrice} onChange={(e) => setEditSvcPrice(e.target.value)} />
                      </label>
                      <label className="field">
                        <span className="field-label">Siklus</span>
                        <input className="input" required value={editSvcCycle} onChange={(e) => setEditSvcCycle(e.target.value)} />
                      </label>
                    </div>
                    <label className="row" style={{ gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
                      <input
                        type="checkbox"
                        checked={editSvcMandatory}
                        onChange={(e) => setEditSvcMandatory(e.target.checked)}
                      />
                      <span>Layanan Wajib</span>
                    </label>
                    <div className="row" style={{ gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-sm btn-primary" disabled={updateServiceMutation.isPending}>
                        {updateServiceMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => setEditingSvcId(null)}>
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="row-between">
                      <div className="stack-xs">
                        <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                          <strong>{s.name}</strong>
                          {s.isMandatory && <span className="badge badge-info">Wajib</span>}
                        </div>
                        <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {formatIDR(s.defaultPrice)} · Siklus {s.billingCycle}
                        </span>
                      </div>
                      <StatusBadge status={s.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </div>
                    <div className="row" style={{ gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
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
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${s.isActive ? 'btn-danger' : 'btn-secondary'}`}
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
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
