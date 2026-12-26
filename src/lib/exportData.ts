import { EXCHANGE_RATES, type CurrencyCode } from "@/lib/utils";

export interface ExportColumn<T = Record<string, unknown>> {
  header: string;
  key?: keyof T;
  getValue?: (row: T) => string | number;
}

function getSafeCellValue<T>(row: T, col: ExportColumn<T>): string | number {
  try {
    if (col?.getValue) {
      const val = col.getValue(row);
      return val === null || val === undefined || (typeof val === "number" && Number.isNaN(val))
        ? ""
        : val;
    }
    if (col?.key !== undefined && row && typeof row === "object") {
      const raw = (row as Record<string, unknown>)[String(col.key)];
      if (raw === null || raw === undefined) return "";
      if (typeof raw === "number") return Number.isNaN(raw) ? 0 : raw;
      if (typeof raw === "boolean") return raw ? "Yes" : "No";
      return String(raw);
    }
  } catch {
    return "";
  }
  return "";
}

function safeFileSlug(title: string): string {
  const clean = (title ?? "export")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const dateStr = new Date().toISOString().slice(0, 10);
  return `nimo-travels-${clean || "report"}-${dateStr}`;
}

function computeColWidths(headers: string[], rows: (string | number)[][]) {
  return headers.map((h, colIdx) => {
    let maxLen = h.length;
    for (const r of rows) {
      const cellLen = String(r?.[colIdx] ?? "").length;
      if (cellLen > maxLen) maxLen = cellLen;
    }
    return { wch: Math.min(48, Math.max(12, maxLen + 3)) };
  });
}

export async function exportToExcel<T>({
  fileName,
  sheetName = "Report",
  columns,
  rows,
}: {
  fileName: string;
  sheetName?: string;
  columns: ExportColumn<T>[];
  rows: T[];
}): Promise<void> {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeCols = Array.isArray(columns) ? columns : [];
  const XLSX = await import("xlsx");

  const headers = safeCols.map((c) => c?.header ?? "");
  const matrix = safeRows.map((row) => safeCols.map((col) => getSafeCellValue(row, col)));

  const ws = XLSX.utils.aoa_to_sheet([headers, ...matrix]);
  ws["!cols"] = computeColWidths(headers, matrix);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (sheetName || "Report").slice(0, 31));
  XLSX.writeFile(wb, `${safeFileSlug(fileName)}.xlsx`);
}

export async function exportWorkbookExcel({
  fileName,
  sheets,
}: {
  fileName: string;
  sheets: {
    sheetName: string;
    columns: ExportColumn<any>[];
    rows: any[];
  }[];
}): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    const safeCols = Array.isArray(sheet?.columns) ? sheet.columns : [];
    const safeRows = Array.isArray(sheet?.rows) ? sheet.rows : [];
    const headers = safeCols.map((c) => c?.header ?? "");
    const matrix = safeRows.map((row) => safeCols.map((col) => getSafeCellValue(row, col)));

    const ws = XLSX.utils.aoa_to_sheet([headers, ...matrix]);
    ws["!cols"] = computeColWidths(headers, matrix);
    XLSX.utils.book_append_sheet(wb, ws, (sheet?.sheetName || "Sheet").slice(0, 31));
  }

  XLSX.writeFile(wb, `${safeFileSlug(fileName)}.xlsx`);
}

export async function exportToPdf<T>({
  title,
  subtitle,
  fileName,
  columns,
  rows,
  orientation = "landscape",
}: {
  title: string;
  subtitle?: string;
  fileName: string;
  columns: ExportColumn<T>[];
  rows: T[];
  orientation?: "portrait" | "landscape";
}): Promise<void> {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeCols = Array.isArray(columns) ? columns : [];

  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableMod.default;

  const doc = new jsPDF({ orientation, unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Branded NIMO-Travels Header (#0b1026 navy + #eb662b orange stripe)
  doc.setFillColor(11, 16, 38);
  doc.rect(0, 0, pageWidth, 68, "F");
  doc.setFillColor(235, 102, 43);
  doc.rect(0, 68, pageWidth, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("NIMO-", 32, 33);
  const nimoWidth = doc.getTextWidth("NIMO-");
  doc.setTextColor(235, 102, 43);
  doc.text("Travels", 32 + nimoWidth, 33);

  doc.setTextColor(210, 215, 230);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(title || "Data Report", 32, 52);

  doc.setTextColor(210, 215, 230);
  doc.setFontSize(9);
  const genText = `Generated: ${new Date().toLocaleString("en-IN")} | Records: ${safeRows.length}`;
  doc.text(genText, pageWidth - 32, 33, { align: "right" });
  if (subtitle) {
    doc.text(subtitle, pageWidth - 32, 50, { align: "right" });
  }

  const head = [safeCols.map((c) => c?.header ?? "")];
  const body = safeRows.map((row) =>
    safeCols.map((col) => String(getSafeCellValue(row, col)))
  );

  autoTable(doc, {
    startY: 90,
    head,
    body: body.length > 0 ? body : [safeCols.map((_, idx) => (idx === 0 ? "No records found" : ""))],
    margin: { left: 32, right: 32, bottom: 38 },
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [20, 24, 43],
      lineColor: [232, 234, 240],
      lineWidth: 0.5,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [11, 16, 38],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 249, 252],
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(151, 151, 151);
      doc.text(
        `NIMO-Travels Operations Hub • Confidential`,
        32,
        pageHeight - 16
      );
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth - 32,
        pageHeight - 16,
        { align: "right" }
      );
    },
  });

  doc.save(`${safeFileSlug(fileName)}.pdf`);
}

export async function exportDetailPdf({
  docTitle,
  referenceCode,
  statusLabel,
  fileName,
  sections,
}: {
  docTitle: string;
  referenceCode: string;
  statusLabel?: string;
  fileName: string;
  sections: { heading: string; rows: [string, string][] }[];
}): Promise<void> {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableMod.default;

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Branded Header
  doc.setFillColor(11, 16, 38);
  doc.rect(0, 0, pageWidth, 74, "F");
  doc.setFillColor(235, 102, 43);
  doc.rect(0, 74, pageWidth, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("NIMO-", 36, 36);
  const w = doc.getTextWidth("NIMO-");
  doc.setTextColor(235, 102, 43);
  doc.text("Travels", 36 + w, 36);

  doc.setTextColor(220, 224, 236);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.text(docTitle || "Record Summary", 36, 56);

  doc.setTextColor(235, 102, 43);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(referenceCode || "REF", pageWidth - 36, 36, { align: "right" });
  if (statusLabel) {
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text(`Status: ${statusLabel.toUpperCase()}`, pageWidth - 36, 54, { align: "right" });
  }

  let cursorY = 100;
  for (const sec of Array.isArray(sections) ? sections : []) {
    if (!sec?.rows?.length) continue;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(11, 16, 38);
    doc.text(sec.heading || "Details", 36, cursorY);

    autoTable(doc, {
      startY: cursorY + 8,
      body: sec.rows.map(([k, v]) => [k ?? "", v ?? "—"]),
      theme: "grid",
      margin: { left: 36, right: 36, bottom: 40 },
      columnStyles: {
        0: { cellWidth: 165, fontStyle: "bold", fillColor: [248, 249, 252], textColor: [75, 85, 99] },
        1: { textColor: [11, 16, 38] },
      },
      styles: {
        fontSize: 9.5,
        cellPadding: 7,
        lineColor: [232, 234, 240],
        lineWidth: 0.5,
      },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 60;
    cursorY = finalY + 24;
  }

  doc.setFontSize(8);
  doc.setTextColor(151, 151, 151);
  doc.text(
    `Generated by NIMO-Travels Operations Hub on ${new Date().toLocaleString("en-IN")}`,
    36,
    pageHeight - 18
  );

  doc.save(`${safeFileSlug(fileName)}.pdf`);
}

export function formatMoneyForExport(amount: number, currency: CurrencyCode): string {
  const rate = EXCHANGE_RATES[currency] ?? 1;
  const converted = Math.round((Number(amount) || 0) * rate);
  return `${currency} ${converted.toLocaleString("en-US")}`;
}
