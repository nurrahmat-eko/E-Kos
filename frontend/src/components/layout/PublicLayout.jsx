import { Outlet } from 'react-router-dom';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { BottomNav } from '@/components/layout/BottomNav';

export function PublicLayout() {
  return (
    <div className="rk-public-shell">
      <main className="rk-public-main">
        <Outlet />
      </main>

      <footer className="rk-public-footer no-print">
        <strong style={{ color: 'var(--color-text)', fontWeight: 600 }}>
          {KOS_PROFILE.name}
        </strong>
        <span>{KOS_PROFILE.address}</span>
        <span>Kontak Pengelola: {KOS_PROFILE.contactPhone}</span>
        <span>Zona Waktu: WIB (UTC+7) · Mata Uang: Rupiah (IDR)</span>
      </footer>

      <BottomNav />
    </div>
  );
}
