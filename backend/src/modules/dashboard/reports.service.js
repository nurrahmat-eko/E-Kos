import { prisma } from "../../config/prisma.js";
import { formatWIB, fromDbDate, todayWIB, wibDayBounds } from "../../utils/date.util.js";
import { maskDestinationNumber } from "../../utils/mask.util.js";

const wib = (d) => (d ? formatWIB(d) : null);
const day = (d) => (d ? fromDbDate(d) : null);

function dateRange(field, { dateFrom, dateTo }) {
  if (!dateFrom && !dateTo) return {};
  const range = {};
  if (dateFrom) range.gte = wibDayBounds(dateFrom).start;
  if (dateTo) range.lte = wibDayBounds(dateTo).end;
  return { [field]: range };
}

const userSelect = { select: { name: true, email: true } };

const paymentColumns = [
  { key: "transactionCode", label: "Kode Transaksi" },
  { key: "type", label: "Jenis" },
  { key: "userName", label: "Nama Pengguna" },
  { key: "userEmail", label: "Email" },
  { key: "roomNumber", label: "Kamar" },
  { key: "amount", label: "Nominal (Rp)" },
  { key: "paymentMethod", label: "Metode" },
  { key: "status", label: "Status" },
  { key: "isSimulation", label: "Simulasi" },
  { key: "submittedAt", label: "Diajukan (WIB)" },
  { key: "decidedAt", label: "Diputuskan (WIB)" },
  { key: "rejectionReason", label: "Alasan Penolakan" },
];

function paymentRow(p) {
  return {
    transactionCode: p.transactionCode,
    type: p.type,
    userName: p.user.name,
    userEmail: p.user.email,
    roomNumber: p.room?.roomNumber ?? null,
    amount: p.amount,
    paymentMethod: p.paymentMethod,
    status: p.status,
    isSimulation: p.isSimulation,
    submittedAt: wib(p.submittedAt),
    decidedAt: wib(p.decidedAt),
    rejectionReason: p.rejectionReason,
  };
}

// Setiap laporan: judul, kolom, dan fungsi query yang mengembalikan baris datar.
const REPORTS = {
  transactions: {
    title: "Laporan Transaksi",
    columns: paymentColumns,
    async fetch(q) {
      const where = { ...dateRange("submittedAt", q) };
      if (q.type) where.type = q.type;
      if (q.status) where.status = q.status;
      const rows = await prisma.paymentTransaction.findMany({
        where,
        include: { user: userSelect, room: { select: { roomNumber: true } } },
        orderBy: { submittedAt: "desc" },
      });
      return rows.map(paymentRow);
    },
  },
  payments: {
    title: "Laporan Pembayaran Disetujui dan Ditolak",
    columns: paymentColumns,
    async fetch(q) {
      const where = {
        status: q.status ?? { in: ["APPROVED", "REJECTED"] },
        // Rekap keputusan dihitung dari waktu keputusan, bukan waktu pengajuan.
        ...dateRange("decidedAt", q),
      };
      if (q.type) where.type = q.type;
      const rows = await prisma.paymentTransaction.findMany({
        where,
        include: { user: userSelect, room: { select: { roomNumber: true } } },
        orderBy: { decidedAt: "desc" },
      });
      return rows.map(paymentRow);
    },
  },
  refunds: {
    title: "Laporan Refund",
    columns: [
      { key: "id", label: "ID Refund" },
      { key: "transactionCode", label: "Kode Transaksi" },
      { key: "paymentType", label: "Jenis Transaksi" },
      { key: "userName", label: "Nama Pengguna" },
      { key: "userEmail", label: "Email" },
      { key: "attemptNumber", label: "Pengajuan ke" },
      { key: "amount", label: "Nominal (Rp)" },
      { key: "destinationType", label: "Tujuan" },
      { key: "destinationNumber", label: "Nomor Tujuan (disamarkan)" },
      { key: "status", label: "Status" },
      { key: "decisionReason", label: "Alasan Keputusan" },
      { key: "submittedAt", label: "Diajukan (WIB)" },
      { key: "decidedAt", label: "Diputuskan (WIB)" },
      { key: "completedAt", label: "Selesai (WIB)" },
    ],
    async fetch(q) {
      const where = { ...dateRange("submittedAt", q) };
      if (q.status) where.status = q.status;
      if (q.type) where.paymentTransaction = { type: q.type };
      const rows = await prisma.refundRequest.findMany({
        where,
        include: {
          user: userSelect,
          paymentTransaction: { select: { transactionCode: true, type: true } },
        },
        orderBy: { submittedAt: "desc" },
      });
      return rows.map((r) => ({
        id: r.id,
        transactionCode: r.paymentTransaction.transactionCode,
        paymentType: r.paymentTransaction.type,
        userName: r.user.name,
        userEmail: r.user.email,
        attemptNumber: r.attemptNumber,
        amount: r.amount,
        destinationType: r.destinationType,
        // Nomor lengkap tidak pernah keluar lewat laporan (SRS-7.1).
        destinationNumber: maskDestinationNumber(r.destinationNumber),
        status: r.status,
        decisionReason: r.decisionReason,
        submittedAt: wib(r.submittedAt),
        decidedAt: wib(r.decidedAt),
        completedAt: wib(r.completedAt),
      }));
    },
  },
  bills: {
    title: "Laporan Tagihan Layanan Tambahan",
    columns: [
      { key: "id", label: "ID Tagihan" },
      { key: "userName", label: "Nama Pengguna" },
      { key: "userEmail", label: "Email" },
      { key: "serviceName", label: "Layanan" },
      { key: "periodLabel", label: "Periode" },
      { key: "amount", label: "Nominal (Rp)" },
      { key: "dueDate", label: "Jatuh Tempo" },
      { key: "status", label: "Status" },
      { key: "cancelReason", label: "Alasan Pembatalan" },
      { key: "createdAt", label: "Dibuat (WIB)" },
    ],
    async fetch(q) {
      const where = { ...dateRange("createdAt", q) };
      if (q.status) where.status = q.status;
      const rows = await prisma.serviceBill.findMany({
        where,
        include: {
          user: userSelect,
          additionalService: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return rows.map((b) => ({
        id: b.id,
        userName: b.user.name,
        userEmail: b.user.email,
        serviceName: b.additionalService.name,
        periodLabel: b.periodLabel,
        amount: b.amount,
        dueDate: day(b.dueDate),
        status: b.status,
        cancelReason: b.cancelReason,
        createdAt: wib(b.createdAt),
      }));
    },
  },
  leases: {
    title: "Laporan Sewa dan Masa Sewa",
    columns: [
      { key: "id", label: "ID Sewa" },
      { key: "userName", label: "Nama Pengguna" },
      { key: "userEmail", label: "Email" },
      { key: "roomNumber", label: "Kamar" },
      { key: "startDate", label: "Mulai" },
      { key: "endDate", label: "Berakhir" },
      { key: "accumulatedMonths", label: "Bulan Akumulasi" },
      { key: "status", label: "Status" },
      { key: "source", label: "Sumber" },
      { key: "createdAt", label: "Dibuat (WIB)" },
    ],
    async fetch(q) {
      const where = { ...dateRange("createdAt", q) };
      if (q.status) where.status = q.status;
      const rows = await prisma.lease.findMany({
        where,
        include: { user: userSelect, room: { select: { roomNumber: true } } },
        orderBy: { createdAt: "desc" },
      });
      return rows.map((l) => ({
        id: l.id,
        userName: l.user.name,
        userEmail: l.user.email,
        roomNumber: l.room.roomNumber,
        startDate: day(l.startDate),
        endDate: day(l.endDate),
        accumulatedMonths: l.accumulatedMonths,
        status: l.status,
        isManual: l.isManual,
        source: l.isManual ? "dibuat manual" : "aplikasi",
        createdAt: wib(l.createdAt),
      }));
    },
  },
  complaints: {
    title: "Laporan Pengaduan",
    columns: [
      { key: "id", label: "ID Pengaduan" },
      { key: "userName", label: "Nama Pengguna" },
      { key: "userEmail", label: "Email" },
      { key: "roomNumber", label: "Kamar" },
      { key: "title", label: "Judul" },
      { key: "status", label: "Status" },
      { key: "createdAt", label: "Diajukan (WIB)" },
      { key: "resolvedAt", label: "Selesai (WIB)" },
    ],
    async fetch(q) {
      const where = { ...dateRange("createdAt", q) };
      if (q.status) where.status = q.status;
      const rows = await prisma.complaint.findMany({
        where,
        include: {
          user: userSelect,
          lease: { select: { room: { select: { roomNumber: true } } } },
        },
        orderBy: { createdAt: "desc" },
      });
      return rows.map((c) => ({
        id: c.id,
        userName: c.user.name,
        userEmail: c.user.email,
        roomNumber: c.lease.room.roomNumber,
        title: c.title,
        status: c.status,
        createdAt: wib(c.createdAt),
        resolvedAt: wib(c.resolvedAt),
      }));
    },
  },
};

export async function buildReport(query) {
  const def = REPORTS[query.reportType];
  const rows = await def.fetch(query);
  const filters = [
    query.dateFrom || query.dateTo
      ? `Periode: ${query.dateFrom ?? "awal"} s.d. ${query.dateTo ?? "sekarang"}`
      : null,
    query.type ? `Jenis: ${query.type}` : null,
    query.status ? `Status: ${query.status}` : null,
  ].filter(Boolean);
  return {
    title: def.title,
    subtitle: [...filters, `Dicetak: ${formatWIB(new Date())} WIB`].join("  |  "),
    columns: def.columns,
    rows,
    fileBase: `laporan-${query.reportType}-${todayWIB()}`,
  };
}
