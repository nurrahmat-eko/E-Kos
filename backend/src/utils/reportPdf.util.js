import PDFDocument from "pdfkit";

const MARGIN = 30;
const FONT_SIZE = 7;
const CELL_PAD = 3;

function cellText(value) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  return String(value);
}

/** Menulis laporan tabel ke PDF A4 lanskap pada stream `out`. */
export function writeReportPdf({ title, subtitle, columns, rows }, out) {
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margin: MARGIN,
    info: { Title: title },
  });
  doc.pipe(out);

  const usable = doc.page.width - MARGIN * 2;
  const colWidth = usable / columns.length;
  const bottom = () => doc.page.height - MARGIN;

  function drawRow(values, bold) {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(FONT_SIZE);
    const texts = values.map(cellText);
    const height =
      Math.max(
        ...texts.map((t) =>
          doc.heightOfString(t, { width: colWidth - CELL_PAD * 2 }),
        ),
      ) +
      CELL_PAD * 2;
    if (doc.y + height > bottom()) {
      doc.addPage();
      if (!bold) drawRow(columns.map((c) => c.label), true);
    }
    const y = doc.y;
    texts.forEach((t, i) => {
      const x = MARGIN + i * colWidth;
      if (bold) doc.rect(x, y, colWidth, height).fill("#eeeeee");
      doc.fillColor("#000000").text(t, x + CELL_PAD, y + CELL_PAD, {
        width: colWidth - CELL_PAD * 2,
        height: height - CELL_PAD,
        lineBreak: true,
      });
      doc.rect(x, y, colWidth, height).strokeColor("#bbbbbb").stroke();
    });
    doc.x = MARGIN;
    doc.y = y + height;
  }

  doc.font("Helvetica-Bold").fontSize(14).text(title, MARGIN, MARGIN);
  doc.font("Helvetica").fontSize(9).fillColor("#555555").text(subtitle);
  doc.fillColor("#000000").moveDown(0.8);

  drawRow(columns.map((c) => c.label), true);
  if (rows.length === 0) {
    doc.moveDown(0.5).font("Helvetica").fontSize(9).text("Tidak ada data.");
  }
  for (const row of rows) drawRow(columns.map((c) => row[c.key]), false);

  doc.end();
}
