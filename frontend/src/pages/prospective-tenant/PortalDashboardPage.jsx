import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { BILL_STATUS, IDENTITY_STATUS } from '@/constants/enums';
import { listMyBills } from '@/features/bills/bills.api';
import { listMyNotifications } from '@/features/notifications/notifications.api';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function PortalDashboardPage() {
  const { user, isActiveTenant, identityStatus, activeLease } = useAuth();

  const billsQuery = useQuery({
    queryKey: ['bills', 'me', { page: 1, limit: 10 }],
    queryFn: () => listMyBills({ page: 1, limit: 10 }),
  });

  const notifQuery = useQuery({
    queryKey: ['notifications', 'me', { page: 1, limit: 5 }],
    queryFn: () => listMyNotifications({ page: 1, limit: 5 }),
  });

  const unpaidBills = (billsQuery.data?.items ?? []).filter(
    (b) => b.status === BILL_STATUS.UNPAID || b.status === BILL_STATUS.OVERDUE
  );
  const notifications = notifQuery.data?.items ?? [];
  const daysLeft = activeLease ? getDaysRemaining(activeLease.endDate) : 0;
  const identityApproved = identityStatus === IDENTITY_STATUS.APPROVED;
  const currentStep = identityApproved ? 2 : 1;

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.6rem' }}>Halo, {user?.name || 'Pengguna'}</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          {isActiveTenant
            ? 'Pantau masa sewa, tagihan layanan, pengaduan, dan bukti transaksi Anda di sini.'
            : 'Lengkapi verifikasi identitas untuk mulai menyewa kamar yang tersedia.'}
        </p>
      </div>

      {isActiveTenant && activeLease ? (
        <div className="card-lg stack-md">
          <div className="row-between">
            <div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>Kamar Huni Aktif</div>
              <h2 style={{ fontSize: '1.35rem' }}>Kamar {activeLease.roomNumber}</h2>
            </div>
            <div className="row" style={{ gap: '0.4rem' }}>
              {activeLease.isManual && (
                <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
              )}
              <StatusBadge status={activeLease.status} />
            </div>
          </div>

          <div className="stack-xs">
            <div className="row-between" style={{ fontSize: '0.82rem' }}>
              <span className="text-muted">
                Berakhir pada {formatDateWIB(activeLease.endDate)} (23:59 WIB)
              </span>
              <strong className="text-primary">Sisa {daysLeft} hari</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(10, 100 - daysLeft * 2))}%` }} />
            </div>
          </div>

          <div className="grid-2">
            <Link to={ROUTES.PORTAL_RENEWAL} className="btn btn-primary btn-block">
              Perpanjang Masa Sewa
            </Link>
            <Link to={ROUTES.PORTAL_LEASE} className="btn btn-outline btn-block">
              Detail Masa Sewa
            </Link>
          </div>
        </div>
      ) : (
        <div className="card-lg stack-md">
          <div className="row-between">
            <strong>Langkah Menyewa Kamar</strong>
            <StatusBadge status={identityStatus} />
          </div>

          <ol className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {[
              { n: 1, title: 'Verifikasi identitas', desc: 'Unggah KTP agar Admin dapat memeriksa akun Anda.', done: identityApproved },
              { n: 2, title: 'Pilih kamar & bayar', desc: 'Pilih kamar yang tersedia, lalu unggah bukti pembayaran.', done: false },
              { n: 3, title: 'Menunggu persetujuan Admin', desc: 'Setelah disetujui, kamar Anda aktif dan menu penghuni terbuka.', done: false },
            ].map((step) => {
              const isCurrent = step.n === currentStep;
              return (
                <li
                  key={step.n}
                  className="card-subtle row"
                  style={{ gap: '0.75rem', opacity: step.n > currentStep ? 0.6 : 1 }}
                >
                  <span className={`badge ${step.done ? 'badge-success' : isCurrent ? 'badge-info' : 'badge-neutral'}`}>
                    {step.done ? '✓' : step.n}
                  </span>
                  <div className="stack-xs">
                    <strong style={{ fontSize: '0.9rem' }}>{step.title}</strong>
                    <span className="text-muted" style={{ fontSize: '0.78rem' }}>{step.desc}</span>
                  </div>
                </li>
              );
            })}
          </ol>

          {identityStatus === IDENTITY_STATUS.PENDING_VERIFICATION ? (
            <div className="alert alert-warning">
              Dokumen Anda sedang diperiksa Admin. Sambil menunggu, Anda sudah bisa melihat katalog kamar.
            </div>
          ) : null}

          <Link
            to={identityApproved ? ROUTES.ROOMS : ROUTES.PORTAL_IDENTITY}
            className="btn btn-primary btn-block"
          >
            {identityApproved ? (
              <>Pilih Kamar <ArrowRight size={15} /></>
            ) : identityStatus === IDENTITY_STATUS.PENDING_VERIFICATION ? (
              'Lihat Status Verifikasi'
            ) : (
              'Mulai Verifikasi Identitas'
            )}
          </Link>
        </div>
      )}

      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <strong>Tagihan Layanan</strong>
            <Link to={ROUTES.PORTAL_BILLS} className="text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Lihat Semua →
            </Link>
          </div>
          {billsQuery.isLoading ? (
            <p className="text-muted" style={{ fontSize: '0.82rem' }}>Memuat tagihan...</p>
          ) : unpaidBills.length > 0 ? (
            <div className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.86rem' }}>
                  {unpaidBills[0].service?.name || 'Layanan Tambahan'}
                </strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  {unpaidBills[0].periodLabel} · {formatIDR(unpaidBills[0].amount)}
                </span>
              </div>
              <StatusBadge status={unpaidBills[0].status} />
            </div>
          ) : (
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>Tidak ada tagihan yang belum lunas.</p>
          )}
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <strong>Notifikasi Terbaru</strong>
            <Link to={ROUTES.PORTAL_NOTIFICATIONS} className="text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Semua →
            </Link>
          </div>
          {notifQuery.isLoading ? (
            <p className="text-muted" style={{ fontSize: '0.82rem' }}>Memuat notifikasi...</p>
          ) : notifications.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>Belum ada notifikasi.</p>
          ) : (
            <div className="stack-xs">
              {notifications.slice(0, 2).map((n) => (
                <div key={n.id} className="card-subtle stack-xs">
                  <strong style={{ fontSize: '0.83rem' }}>{n.title}</strong>
                  <span className="text-muted" style={{ fontSize: '0.76rem' }}>{n.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
