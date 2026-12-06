import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { IDENTITY_STATUS } from '@/constants/enums';
import { DEMO_BILLS, DEMO_LEASE, DEMO_NOTIFICATIONS } from '@/services/demoData';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function PortalDashboardPage() {
  const { user, isActiveTenant, identityStatus } = useAuth();
  const unpaidBills = DEMO_BILLS.filter((b) => b.status === 'UNPAID' || b.status === 'OVERDUE');
  const daysLeft = getDaysRemaining(DEMO_LEASE.endDate);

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

      {/* Ringkasan Utama sesuai status Penyewa vs Calon Penyewa */}
      {isActiveTenant ? (
        <div className="card-lg stack-md">
          <div className="row-between">
            <div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>Kamar Huni Aktif</div>
              <h2 style={{ fontSize: '1.35rem' }}>
                Kamar {DEMO_LEASE.roomNumber} · {DEMO_LEASE.roomType}
              </h2>
            </div>
            <StatusBadge status={DEMO_LEASE.status} />
          </div>

          <div className="stack-xs">
            <div className="row-between" style={{ fontSize: '0.82rem' }}>
              <span className="text-muted">Berakhir pada {formatDateWIB(DEMO_LEASE.endDate)} (23:59 WIB)</span>
              <strong className="text-primary">Sisa {daysLeft} hari</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: '82%' }} />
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
            <strong>Progres Penyewaan Langsung</strong>
            <StatusBadge status={identityStatus} />
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: identityStatus === IDENTITY_STATUS.APPROVED ? '66%' : '33%' }}
            />
          </div>
          <p className="text-muted" style={{ fontSize: '0.86rem' }}>
            {identityStatus === IDENTITY_STATUS.APPROVED
              ? 'Identitas Anda sudah disetujui! Silakan pilih kamar Tersedia di katalog untuk melanjutkan penyewaan.'
              : 'Unggah data & dokumen identitas terlebih dahulu agar Admin dapat memverifikasi akun Anda.'}
          </p>
          <div className="grid-2">
            <Link to={ROUTES.PORTAL_IDENTITY} className="btn btn-outline btn-block">
              Status Identitas
            </Link>
            <Link to={ROUTES.ROOMS} className="btn btn-primary btn-block">
              Jelajahi Kamar <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}

      {/* Kartu Ringkas Tagihan & Notifikasi */}
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <strong>Tagihan Layanan</strong>
            <Link to={ROUTES.PORTAL_BILLS} className="text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Lihat Semua →
            </Link>
          </div>
          {unpaidBills.length > 0 ? (
            <div className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.86rem' }}>{unpaidBills[0].serviceName}</strong>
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
          <div className="stack-xs">
            {DEMO_NOTIFICATIONS.slice(0, 2).map((n) => (
              <div key={n.id} className="card-subtle stack-xs">
                <strong style={{ fontSize: '0.83rem' }}>{n.title}</strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>{n.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
