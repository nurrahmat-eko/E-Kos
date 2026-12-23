import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
    return <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>Memuat bukti transaksi...</div>;
  }

  if (isError || !receipt) {
    return (
      <div className="stack-md">
        <Link to={backRoute} className="row text-primary" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Kembali ke Transaksi
        </Link>
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      </div>
    );
  }

  const summary = receipt.summary || {};
  const roomNumber = summary.room?.roomNumber ?? summary.roomNumber;
  const serviceName = summary.service?.name ?? summary.serviceName;
  const periodLabel = summary.service?.periodLabel ?? summary.periodLabel;

  return (
    <div className="stack-md">
      <div className="row-between no-print">
        <Link to={backRoute} className="row text-primary" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Kembali ke Transaksi
        </Link>
        <div className="row" style={{ gap: '0.5rem' }}>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="btn btn-outline btn-sm"
          >
            <Download size={15} /> {downloading ? 'Mengunduh...' : 'Unduh PDF'}
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
            <Printer size={15} /> Cetak
          </button>
        </div>
      </div>

      {pdfError && <div className="alert alert-danger no-print">{pdfError}</div>}

      <article className="receipt-paper stack-md">
        <div className="row-between">
          <div>
            <h1 style={{ fontSize: '1.35rem' }}>E-Kos — Bukti Transaksi</h1>
            <div className="text-muted font-mono" style={{ fontSize: '0.8rem' }}>
              {receipt.receiptNumber}
            </div>
          </div>
          <StatusBadge status={receipt.status} />
        </div>

        {receipt.isSimulation && (
          <div
            style={{
              textAlign: 'center',
              padding: '0.55rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-warning-bg)',
              color: '#7c4a10',
              fontWeight: 700,
              fontSize: '0.78rem',
              letterSpacing: '0.04em',
            }}
          >
            {receipt.label || 'TRANSAKSI SIMULASI (MVP)'} — BUKAN TRANSAKSI UANG SUNGGUHAN
          </div>
        )}

        <hr className="divider-dashed" />

        <div className="stack-xs" style={{ fontSize: '0.88rem' }}>
          <div className="row-between">
            <span className="text-muted">Kode Transaksi</span>
            <strong className="font-mono">{receipt.transactionCode}</strong>
          </div>
          {summary.user?.name && (
            <div className="row-between">
              <span className="text-muted">Nama Pengguna</span>
              <strong>{summary.user.name}</strong>
            </div>
          )}
          <div className="row-between">
            <span className="text-muted">Waktu Pencatatan</span>
            <span>{receipt.recordedAtWIB} WIB</span>
          </div>
          <div className="row-between">
            <span className="text-muted">Jenis Transaksi</span>
            <span>{summary.typeLabel || STATUS_META[receipt.type]?.label || receipt.type}</span>
          </div>
          {roomNumber && (
            <div className="row-between">
              <span className="text-muted">Kamar & Durasi</span>
              <span>
                Kamar {roomNumber}
                {summary.durationMonths ? ` · ${summary.durationMonths} Bulan` : ''}
              </span>
            </div>
          )}
          {serviceName && (
            <div className="row-between">
              <span className="text-muted">Layanan</span>
              <span>
                {serviceName} {periodLabel ? `(${periodLabel})` : ''}
              </span>
            </div>
          )}
          {summary.paymentMethod && (
            <div className="row-between">
              <span className="text-muted">Metode Pembayaran</span>
              <span>{STATUS_META[summary.paymentMethod]?.label || summary.paymentMethod}</span>
            </div>
          )}
          {summary.rejectionReason && (
            <div className="row-between text-danger">
              <span>Alasan Penolakan</span>
              <strong>{summary.rejectionReason}</strong>
            </div>
          )}
        </div>

        <hr className="divider-dashed" />

        <div className="row-between" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
          <span>Nominal Total (IDR)</span>
          <span className="tabular text-primary">{formatIDR(receipt.amount)}</span>
        </div>
      </article>
    </div>
  );
}
