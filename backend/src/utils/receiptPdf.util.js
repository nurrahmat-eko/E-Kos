import PDFDocument from "pdfkit";

const TYPE_LABELS = {
  INITIAL_RENT: "Sewa Awal",
  RENEWAL: "Perpanjangan Sewa",
  SERVICE_BILL: "Tagihan Layanan",
};
const STATUS_LABELS = {
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};
const METHOD_LABELS = { TRANSFER_BANK: "Transfer Bank (simulasi)", EWALLET: "Dompet Digital (simulasi)" };

export function formatRupiah(amount) {
  return `Rp ${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function describe(summary) {
  const lines = [];
  if (summary.room) lines.push(`Kamar ${summary.room.roomNumber} (${summary.room.roomType})`);
  if (summary.durationMonths) lines.push(`Durasi ${summary.durationMonths} bulan`);
  if (summary.period) lines.push(`Periode ${summary.period.startDate} s.d. ${summary.period.endDate}`);
  if (summary.service) lines.push(`${summary.service.name} - ${summary.service.periodLabel}`);
  return lines.join("\n") || "-";
}

/** Menulis PDF bukti transaksi ke stream `out` (misal respons Express). */
export function writeReceiptPdf(receipt, out) {
  const { summary } = receipt;
  const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: receipt.receiptNumber } });
  doc.pipe(out);

  doc.fontSize(18).font("Helvetica-Bold").text("E-Kos - Bukti Transaksi", { align: "center" });
  doc.moveDown(0.5);
  doc.fontSize(14).fillColor("#b00020").text(receipt.label, { align: "center" });
  doc.fontSize(9).fillColor("#555555").font("Helvetica")
    .text("Simulasi pembayaran. Bukan bukti penerimaan uang sungguhan.", { align: "center" });
  doc.moveDown(1.5).fillColor("#000000");

  const rows = [
    ["Nomor Bukti", receipt.receiptNumber],
    ["Kode Transaksi", receipt.transactionCode],
    ["Waktu Pencatatan", `${receipt.recordedAtWIB} WIB`],
    ["Jenis Transaksi", TYPE_LABELS[receipt.type] ?? receipt.type],
    ["Keterangan", describe(summary)],
    ["Metode", METHOD_LABELS[summary.paymentMethod] ?? summary.paymentMethod],
    ["Nama Pengguna", summary.user?.name ?? "-"],
    ["Nominal", formatRupiah(receipt.amount)],
    ["Status", STATUS_LABELS[receipt.status] ?? receipt.status],
  ];
  if (summary.rejectionReason) rows.push(["Alasan Penolakan", summary.rejectionReason]);

  doc.fontSize(11);
  for (const [label, value] of rows) {
    const y = doc.y;
    doc.font("Helvetica-Bold").text(label, 50, y, { width: 150 });
    doc.font("Helvetica").text(String(value), 210, y, { width: 335 });
    doc.moveDown(0.6);
  }

  doc.moveDown(2).fontSize(9).fillColor("#555555")
    .text(`Dokumen dibuat otomatis oleh sistem E-Kos. ${receipt.label}.`, 50, doc.y, { align: "center" });
  doc.end();
}
