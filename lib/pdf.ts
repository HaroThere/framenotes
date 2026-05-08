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
};

/**
 * Generates a clean black-and-white PDF of revision comments.
 */
export function generateRevisionsPDF(project: Project, comments: Comment[]) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const margin = 56;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = margin;

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(project.title, margin, y);
  y += 24;

  // Meta
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  const metaLines: string[] = [];
  if (project.editor_name) metaLines.push(`Editor: ${project.editor_name}`);
  if (project.client_name) metaLines.push(`Client: ${project.client_name}`);
  metaLines.push(`Generated: ${new Date().toLocaleString()}`);
  metaLines.forEach((line) => {
    doc.text(line, margin, y);
    y += 14;
  });
  y += 8;

  // Divider
  doc.setDrawColor(200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Comments
  doc.setTextColor(20);
  doc.setFontSize(11);
  const maxWidth = pageWidth - margin * 2 - 60;

  if (comments.length === 0) {
    doc.setTextColor(140);
    doc.text("No comments.", margin, y);
  } else {
    comments.forEach((c, i) => {
      const stamp = c.timestamp_seconds !== null
        ? `[${formatTimestamp(c.timestamp_seconds)}]`
        : `[General]`;
      const lines = doc.splitTextToSize(c.comment_text, maxWidth) as string[];
      const blockHeight = lines.length * 14 + 6;

      if (y + blockHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }

      doc.setFont("courier", "normal");
      doc.setTextColor(80);
      doc.text(stamp, margin, y);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(20);
      doc.text(lines, margin + 60, y);

      y += blockHeight;
      if (i < comments.length - 1) y += 4;
    });
  }

  const filename = `${slug(project.title)}-revisions.pdf`;
  doc.save(filename);
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "project";
}
