import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { getPaymentReceipt } from '@/features/payments/payments.api';
import { downloadReceiptPdf } from '@/services/fileService';
import { STATUS_META, USER_ROLE } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';

export function ReceiptPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const backRoute = user?.role === USER_ROLE.ADMIN ? ROUTES.ADMIN_PAYMENTS : ROUTES.PORTAL_PAYMENTS;
  const [pdfError, setPdfError] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const { data: receipt, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['payments', id, 'receipt'],
    queryFn: () => getPaymentReceipt(id),
    enabled: Boolean(id),
  });

  const handleDownloadPdf = async () => {
    setPdfError(null);
    setDownloading(true);
    try {
      await downloadReceiptPdf(id, `${receipt?.receiptNumber || 'bukti-ekos'}.pdf`);
    } catch (err) {
      setPdfError(extractApiError(err).message);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return <Skeleton rows={4} mediaHeight={80} />;
  }

  if (isError || !receipt) {
    return (
      <div className="rk-stack">
        <Button variant="secondary" size="sm" to={backRoute}>
          <ArrowLeft size={16} aria-hidden="true" /> Kembali
        </Button>
        <ErrorState
          message={error ? extractApiError(error).message : 'Bukti transaksi tidak ditemukan.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const summary = receipt.summary || {};
  const roomNumber = summary.room?.roomNumber ?? summary.roomNumber;
  const serviceName = summary.service?.name ?? summary.serviceName;
  const periodLabel = summary.service?.periodLabel ?? summary.periodLabel;

  return (
    <div className="rk-stack">
      <div className="rk-row no-print">
        <Button variant="secondary" size="sm" to={backRoute}>
          <ArrowLeft size={16} aria-hidden="true" /> Kembali
        </Button>
        <div className="rk-inline">
          <Button variant="secondary" size="sm" loading={downloading} onClick={handleDownloadPdf}>
            <Download size={15} aria-hidden="true" /> {downloading ? 'Mengunduh...' : 'Unduh PDF'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" /> Cetak / Simpan PDF
          </Button>
        </div>
      </div>

      {pdfError && (
        <div className="rk-notice rk-notice--danger no-print" role="alert">
          {pdfError}
        </div>
      )}

      <article className="rk-receipt-card">
        <div className="rk-row">
          <div>
            <h2 className="rk-h2">E-Kos — Bukti Transaksi</h2>
            <div className="text-muted font-mono" style={{ fontSize: '0.8rem' }}>
              {receipt.receiptNumber}
            </div>
          </div>
          <StatusBadge status={receipt.status} />
        </div>

        {receipt.isSimulation && (
          <div
            className="rk-notice rk-notice--info"
            style={{ justifyContent: 'center', textAlign: 'center', fontWeight: 600 }}
          >
            {receipt.label || 'TRANSAKSI SIMULASI (MVP)'} — BUKAN TRANSAKSI UANG SUNGGUHAN
          </div>
        )}

        <hr className="rk-divider-dashed" />

        <div className="rk-stack-sm" style={{ fontSize: '0.875rem' }}>
          <div className="rk-row">
            <span className="text-muted">Kode Transaksi</span>
            <strong className="font-mono">{receipt.transactionCode}</strong>
          </div>
          {summary.user?.name && (
            <div className="rk-row">
              <span className="text-muted">Nama Pengguna</span>
              <strong>{summary.user.name}</strong>
            </div>
          )}
          <div className="rk-row">
            <span className="text-muted">Waktu Pencatatan</span>
            <span>{receipt.recordedAtWIB} WIB</span>
          </div>
          <div className="rk-row">
            <span className="text-muted">Jenis Transaksi</span>
            <span>{summary.typeLabel || STATUS_META[receipt.type]?.label || receipt.type}</span>
          </div>
          {roomNumber && (
            <div className="rk-row">
              <span className="text-muted">Kamar & Durasi</span>
              <span>
                Kamar {roomNumber}
                {summary.durationMonths ? ` · ${summary.durationMonths} Bulan` : ''}
              </span>
            </div>
          )}
          {serviceName && (
            <div className="rk-row">
              <span className="text-muted">Layanan</span>
              <span>
                {serviceName} {periodLabel ? `(${periodLabel})` : ''}
              </span>
            </div>
          )}
          {summary.paymentMethod && (
            <div className="rk-row">
              <span className="text-muted">Metode Pembayaran</span>
              <span>{STATUS_META[summary.paymentMethod]?.label || summary.paymentMethod}</span>
            </div>
          )}
          {summary.rejectionReason && (
            <div className="rk-row text-danger">
              <span>Alasan Penolakan</span>
              <strong>{summary.rejectionReason}</strong>
            </div>
          )}
        </div>

        <hr className="rk-divider-dashed" />

        <div className="rk-row">
          <strong>Nominal Total (IDR)</strong>
          <h2 className="rk-h2 tabular text-primary">{formatIDR(receipt.amount)}</h2>
        </div>
      </article>
    </div>
  );
}
