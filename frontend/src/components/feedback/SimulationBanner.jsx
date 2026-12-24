import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export function SimulationBanner({ compact = false }) {
  return (
    <Card
      variant="info"
      className="rk-card--panel"
      role="status"
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
    >
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
      <div style={{ fontSize: '0.875rem', lineHeight: 1.45 }}>
        <strong>Simulasi Pembayaran — Bukan Transaksi</strong>
        {!compact && (
          <p style={{ marginTop: 2 }}>
            Seluruh proses pembayaran dan refund bersifat simulasi dengan unggah bukti dan
            verifikasi manual Admin. Tidak ada uang sungguhan yang berpindah melalui aplikasi.
          </p>
        )}
      </div>
    </Card>
  );
}
