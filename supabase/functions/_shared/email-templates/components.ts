import { BRAND_COLOR } from "./base-layout.ts";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

/** Content is template-authored HTML, including emphasis tags. */
export function paragraph(content: string): string {
  return `<p style="margin:0 0 20px;color:#374151;font-size:16px;line-height:1.6;">${content}</p>`;
}

export function button(label: string, url: string): string {
  return `<div style="text-align:center;margin:24px 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background-color:${BRAND_COLOR};color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;">${escapeHtml(label)}</a></div>`;
}

export function infoTable(rows: { label: string; value: string }[]): string {
  return `<table role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0;">${rows.map(({ label, value }) => `<tr><td style="padding:12px;border-bottom:1px solid #e5e7eb;font-weight:600;">${escapeHtml(label)}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(value)}</td></tr>`).join("")}</table>`;
}

export function notice(content: string, tone: "amber" | "red" | "green", title?: string): string {
  const colors = {
    amber: { background: "#fef3c7", border: "#f59e0b", text: "#92400e" },
    red: { background: "#fee2e2", border: "#ef4444", text: "#991b1b" },
    green: { background: "#d1fae5", border: BRAND_COLOR, text: "#065f46" },
  }[tone];
  return `<div style="background-color:${colors.background};border-left:4px solid ${colors.border};padding:16px;margin-bottom:24px;color:${colors.text};line-height:1.6;">${title ? `<strong>${escapeHtml(title)}</strong><br>` : ""}${content}</div>`;
}

export function signoff(): string {
  return paragraph("À bientôt,<br><strong>L’équipe Depan.Pro</strong>");
}