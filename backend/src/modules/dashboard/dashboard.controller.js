import { buildCsv } from "../../utils/csv.util.js";
import { writeReportPdf } from "../../utils/reportPdf.util.js";
import { sendSuccess } from "../../utils/response.util.js";
import * as dashboardService from "./dashboard.service.js";
import { buildReport } from "./reports.service.js";

export async function dashboard(req, res) {
  const data = await dashboardService.getDashboard();
  sendSuccess(res, { message: "Ringkasan dashboard.", data });
}

export async function report(req, res) {
  const { rows } = await buildReport(req.validated.query);
  sendSuccess(res, { message: "Laporan.", data: rows });
}

export async function exportReport(req, res) {
  const query = req.validated.query;
  const report = await buildReport(query);
  res.setHeader("Cache-Control", "private, no-store");
  if (query.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${report.fileBase}.csv"`,
    );
    res.send(buildCsv(report.columns, report.rows));
    return;
  }
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${report.fileBase}.pdf"`,
  );
  writeReportPdf(report, res);
}
