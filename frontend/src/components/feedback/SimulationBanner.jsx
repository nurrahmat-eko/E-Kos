import { AlertTriangle } from 'lucide-react';

export function SimulationBanner({ compact = false }) {
  return (
    <div className="alert alert-warning" role="status">
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong>Pembayaran Demo</strong> - {' '}
        {compact
          ? 'Verifikasi manual oleh Admin, tanpa transaksi uang sungguhan.'
          : 'Unggah bukti pembayaran, lalu Admin memverifikasinya secara manual. Tidak ada uang sungguhan yang diproses lewat aplikasi.'}
      </div>
    </div>
  );
}
