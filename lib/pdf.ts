import jsPDF from "jspdf";
import { formatTimestamp } from "./time";

type Project = {
  title: string;
  editor_name: string | null;
  client_name: string | null;
};

type Comment = {
  timestamp_seconds: number | null;
  comment_text: string;
  created_at?: string;
};

export function generateRevisionsPDF(project: Project, comments: Comment[]) {
  // Generals first (by created_at), then timestamps ascending
  const sorted = [...comments].sort((a, b) => {
    if (a.timestamp_seconds === null && b.timestamp_seconds === null) {
      if (!a.created_at || !b.created_at) return 0;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (a.timestamp_seconds === null) return -1;
    if (b.timestamp_seconds === null) return 1;
    return a.timestamp_seconds - b.timestamp_seconds;
  });

  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const PW = doc.internal.pageSize.getWidth();   // 612
  const PH = doc.internal.pageSize.getHeight();  // 792

  // Layout constants
  const ML = 64;               // left margin
  const MR = 64;               // right margin (right edge at PW-MR = 548)
  const BADGE_W = 60;          // badge column width
  const TX = ML + BADGE_W;    // text column x = 124
  const TW = PW - MR - TX;   // text max width = 424

  // Vertical landmarks
  const HDR_Y = 68;                      // header text baseline
  const HDR_DIV = 84;                    // thin line below header
  const FOOTER_LINE = PH - 64;          // footer rule = 728
  const FOOTER_TEXT = FOOTER_LINE + 14; // footer text baseline = 742
  const CONTENT_BOTTOM = FOOTER_LINE - 4; // last safe y for content = 724
  const NEXT_PAGE_TOP = HDR_DIV + 24;   // y on page 2+ after header = 108

  // ── HELPERS ────────────────────────────────────────────────────────────────

  function drawHeader() {
    // Wordmark — Times Italic for editorial tone
    doc.setFont("times", "italic");
    doc.setFontSize(14);
    doc.setTextColor("#18181b");
    doc.text("FrameNotes", ML, HDR_Y);

    // Document label — right-aligned
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor("#71717a");
    doc.text("REVISION NOTES", PW - MR, HDR_Y, { align: "right" });

    // Header divider
    doc.setDrawColor("#d4d4d8");
    doc.setLineWidth(0.5);
    doc.line(ML, HDR_DIV, PW - MR, HDR_DIV);
  }

  // Render an array of pre-split lines with explicit line height control
  function renderLines(lines: string[], x: number, startY: number, lineH: number) {
    lines.forEach((line, i) => doc.text(line, x, startY + i * lineH));
  }

  // ── PAGE 1: HEADER + PROJECT BLOCK ────────────────────────────────────────

  drawHeader();
  let y = HDR_DIV + 52; // title baseline: 136

  // Project title — large, single-line hero
  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.setTextColor("#09090b");
  const titleParts = doc.splitTextToSize(project.title, PW - ML - MR) as string[];
  const displayTitle = titleParts.length > 1
    ? titleParts[0].trimEnd() + "…"
    : titleParts[0];
  doc.text(displayTitle, ML, y);
  y += 34;

  // Meta block — labeled rows
  const META_VAL_X = ML + 76;
  const META_ROW_H = 14;

  function metaRow(label: string, value: string) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor("#a1a1aa");
    doc.text(label, ML, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor("#52525b");
    doc.text(value, META_VAL_X, y);
    y += META_ROW_H;
  }

  if (project.editor_name) metaRow("EDITOR", project.editor_name);
  if (project.client_name) metaRow("CLIENT", project.client_name);

  const now = new Date();
  const genDate =
    now.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) +
    " at " +
    now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  metaRow("GENERATED", genDate);

  // Section heading
  y += 28;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor("#71717a");
  doc.text("REVISIONS", ML, y);
  y += 6;
  doc.setDrawColor("#e4e4e7");
  doc.setLineWidth(0.25);
  doc.line(ML, y, PW - MR, y);
  y += 18;

  // ── COMMENTS ──────────────────────────────────────────────────────────────

  if (sorted.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor("#a1a1aa");
    doc.text("No revision comments.", ML, y);
  } else {
    sorted.forEach((c, i) => {
      const isGeneral = c.timestamp_seconds === null;
      // General comments render slightly larger — subtle visual weight difference
      const textSize = isGeneral ? 12 : 11;
      const lineH = isGeneral ? 17 : 15;
      const interGap = 20;

      doc.setFont("times", "normal");
      doc.setFontSize(textSize);
      const lines = doc.splitTextToSize(c.comment_text, TW) as string[];
      const blockH = lines.length * lineH;

      // Page break — push entire comment to next page, never mid-comment
      const fitsOnAPage = blockH <= CONTENT_BOTTOM - NEXT_PAGE_TOP;
      if (fitsOnAPage && y + blockH > CONTENT_BOTTOM) {
        doc.addPage();
        drawHeader();
        y = NEXT_PAGE_TOP;
      }

      // Badge
      if (isGeneral) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor("#27272a");
        doc.text("GENERAL", ML, y);
      } else {
        doc.setFont("courier", "normal");
        doc.setFontSize(9);
        doc.setTextColor("#4a6b8a");
        doc.text(formatTimestamp(c.timestamp_seconds as number), ML, y);
      }

      // Comment body
      doc.setFont("times", "normal");
      doc.setFontSize(textSize);
      doc.setTextColor("#18181b");
      renderLines(lines, TX, y, lineH);

      y += blockH;
      if (i < sorted.length - 1) y += interGap;
    });
  }

  // ── FOOTERS — post-process every page once total count is known ───────────

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    doc.setDrawColor("#e4e4e7");
    doc.setLineWidth(0.25);
    doc.line(ML, FOOTER_LINE, PW - MR, FOOTER_LINE);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor("#a1a1aa");
    doc.text("framenotes.app", ML, FOOTER_TEXT);
    doc.text(`Page ${p} of ${totalPages}`, PW - MR, FOOTER_TEXT, { align: "right" });
  }

  doc.save(`${slug(project.title)}-revisions.pdf`);
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "project";
}
