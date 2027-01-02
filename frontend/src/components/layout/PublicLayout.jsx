import { Link, Outlet } from 'react-router-dom';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { ROUTES } from '@/routes/routePaths';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { BottomNav } from '@/components/layout/BottomNav';

export function PublicLayout() {
  return (
    <div className="rk-public-page">
      <PublicNavbar />

      <div className="rk-public-shell">
        <main className="rk-public-main">
          <Outlet />
        </main>

        <footer className="rk-public-footer no-print">
          <div className="rk-public-footer-col">
            <strong style={{ color: 'var(--color-text)', fontWeight: 600 }}>
              {KOS_PROFILE.name}
            </strong>
            <span>{KOS_PROFILE.address}</span>
          </div>
          <div className="rk-public-footer-col">
            <span>Kontak Pengelola: {KOS_PROFILE.contactPhone}</span>
            <span>Zona Waktu: WIB (UTC+7) · Mata Uang: Rupiah (IDR)</span>
          </div>
          <nav className="rk-public-footer-col" aria-label="Tautan cepat footer">
            <Link to={ROUTES.ROOMS}>Lihat Kamar</Link>
            <Link to={ROUTES.HOUSE_RULES}>Peraturan Kos</Link>
            <Link to={ROUTES.ACCOUNT}>Akun Saya</Link>
          </nav>
        </footer>
      </div>

      <BottomNav />
    </div>
  );
}
