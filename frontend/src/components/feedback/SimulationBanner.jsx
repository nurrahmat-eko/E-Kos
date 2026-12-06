import { AlertTriangle } from 'lucide-react';

export function SimulationBanner({ compact = false }) {
  return (
    <div className="alert alert-warning" role="status">
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong>Mode Simulasi Pembayaran (MVP)</strong> —{' '}
        {compact
          ? 'Verifikasi manual oleh Admin, tanpa transaksi uang sungguhan.'
          : 'Seluruh proses pembayaran dan refund pada tahap ini bersifat simulasi dengan unggah bukti dan verifikasi manual Admin. Tidak ada uang sungguhan yang berpindah melalui aplikasi.'}
      </div>
    </div>
  );
}
