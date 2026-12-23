import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AdminQuote } from '@/services/interfaces/admin-quotes.interface';
import { CATEGORY_LABELS, STATUS_LABELS } from '@/types/intervention.types';

const COMPANY = {
  name: 'Dépan.Pro',
  legal: 'SAS au capital de 1 000 €',
  address: '7 place du 11 Novembre 1918, 93000 Bobigny',
  rcs: '992 525 576 R.C.S. Bobigny',
  siret: 'SIRET 992 525 576 00037',
  vat: 'TVA intracommunautaire FR41 992 525 576',
  phone: 'Tél. 01 84 60 86 30',
  email: 'contact@depan.pro',
  web: 'https://depan.pro',
  insurance: 'Assurance RC Pro : BPCE — contrat n° 175176409 Q 001 — couverture Île-de-France',
};

function euro(value: number | null | undefined): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value ?? 0));
}

function dateFr(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('fr-FR');
}

function clientName(quote: AdminQuote): string {
  const name = [quote.clientFirstName, quote.clientLastName].filter(Boolean).join(' ').trim();
  return name || quote.companyName || 'Client';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function buildAdminQuotePdf(quote: AdminQuote): { blob: Blob; base64: string; filename: string } {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = margin;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor('#0b2e26');
  doc.text('DEVIS', margin, y);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`N° ${quote.reference}`, pageWidth - margin, y, { align: 'right' });
  y += 6;
  doc.setFontSize(9);
  doc.setTextColor('#4b5563');
  doc.text(`Date d'édition : ${dateFr(quote.createdAt)}`, margin, y);
  doc.text(`Valable jusqu'au : ${dateFr(quote.validUntil)}`, pageWidth - margin, y, { align: 'right' });
  y += 7;

  doc.setDrawColor('#d1d5db');
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Parties
  doc.setFontSize(9);
  doc.setTextColor('#0b2e26');
  doc.setFont('helvetica', 'bold');
  doc.text('PRESTATAIRE', margin, y);
  doc.text('CLIENT', pageWidth / 2 + 4, y);
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const left = [
    COMPANY.name,
    COMPANY.legal,
    COMPANY.address,
    COMPANY.rcs,
    COMPANY.siret,
    COMPANY.vat,
    COMPANY.phone,
    COMPANY.email,
    COMPANY.web,
  ];
  const right = [
    clientName(quote),
    quote.companyName && quote.companyName !== clientName(quote) ? quote.companyName : null,
    quote.clientEmail,
    quote.clientPhone,
    quote.address,
    [quote.postalCode, quote.city].filter(Boolean).join(' '),
    quote.siret ? `SIRET ${quote.siret}` : null,
    quote.vatNumber ? `TVA ${quote.vatNumber}` : null,
  ].filter((v): v is string => Boolean(v));
  left.forEach((line, i) => doc.text(line, margin, y + i * 4));
  right.forEach((line, i) => doc.text(line, pageWidth / 2 + 4, y + i * 4));
  y += Math.max(left.length, right.length) * 4 + 5;

  // Objet
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('OBJET DU DEVIS', margin, y);
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const categoryLabel = quote.category === 'other' ? 'Autre' : CATEGORY_LABELS[quote.category];
  const objectLine = `${categoryLabel} — ${quote.title}`;
  const objectLines = doc.splitTextToSize(objectLine, pageWidth - margin * 2);
  doc.text(objectLines, margin, y);
  y += objectLines.length * 4 + 2;
  if (quote.description) {
    const descLines = doc.splitTextToSize(quote.description, pageWidth - margin * 2);
    doc.setFontSize(8.5);
    doc.text(descLines, margin, y);
    y += descLines.length * 4 + 2;
  }
  if (quote.technicianId) {
    doc.setFontSize(8.5);
    doc.text(`Technicien prévu : ${quote.technicianId}`, margin, y);
    y += 4;
  }

  // Lignes
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Description', 'Qté', 'P.U. HT', 'Total HT']],
    body: quote.lines.map((line) => [
      line.description ? `${line.label}\n${line.description}` : line.label,
      String(line.multiplier),
      euro(line.basePrice),
      euro(line.calculatedPrice),
    ]),
    styles: { fontSize: 8, cellPadding: 2, textColor: '#111827' },
    headStyles: { fillColor: '#0b2e26', textColor: '#ffffff', fontStyle: 'bold' },
    columnStyles: { 1: { halign: 'center', cellWidth: 14 }, 2: { halign: 'right', cellWidth: 26 }, 3: { halign: 'right', cellWidth: 28 } },
  });
  // @ts-expect-error lastAutoTable is added by jspdf-autotable
  y = doc.lastAutoTable.finalY + 6;

  // Totaux
  const totalX = pageWidth - margin - 70;
  doc.setFontSize(9);
  doc.text('TOTAL HT', totalX, y);
  doc.text(euro(quote.totalHt), pageWidth - margin, y, { align: 'right' });
  y += 5;
  if (quote.vatRate > 0) {
    doc.text(`TVA (${quote.vatRate} %)`, totalX, y);
    doc.text(euro(quote.vatAmount), pageWidth - margin, y, { align: 'right' });
    y += 5;
  } else {
    doc.text('TVA (0 %)', totalX, y);
    doc.text(euro(0), pageWidth - margin, y, { align: 'right' });
    y += 5;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('TOTAL TTC', totalX, y);
  doc.text(euro(quote.totalTtc), pageWidth - margin, y, { align: 'right' });
  y += 8;

  // Mentions légales et conditions
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor('#374151');
  const legal: string[] = [];
  if (quote.billingType === 'b2b' && quote.vatRate === 0) {
    legal.push('TVA non applicable — autoliquidation de la TVA par le preneur (art. 283-2 nonies du CGI).');
  }
  legal.push(`Conditions de paiement : ${quote.paymentTerms || (quote.billingType === 'b2b'
    ? 'paiement au début du mois suivant la facture'
    : "paiement en fin d'intervention")}.`);
  legal.push('Pénalités de retard (professionnels) : taux d\'intérêt légal majoré + indemnité forfaitaire de 40 €. Escompte : néant.');
  legal.push(COMPANY.insurance + '.');
  if (quote.billingType === 'client') {
    legal.push('Droit de rétractation : 14 jours pour les contrats conclus à distance ou hors établissement (formulaire type joint sur demande).');
    legal.push('Médiateur de la consommation : aucun médiateur désigné à ce jour — contactez contact@depan.pro en cas de litige.');
    legal.push('Garanties légales : garantie de conformité et garantie des vices cachés applicables.');
  }
  legal.push('Prix en euros. Devis gratuit. Pour accepter ce devis, retournez-le signé précédé de la mention « Bon pour accord » et daté.');
  legal.push('Travaux : mention « Devis reçu avant l\'exécution des travaux » à faire figurer avant signature.');
  legal.push('Zones d\'intervention : Île-de-France.');
  if (quote.clientNotes) legal.push(`Conditions particulières : ${quote.clientNotes}`);
  for (const paragraph of legal) {
    const lines = doc.splitTextToSize(paragraph, pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * 3.6 + 1.2;
  }

  // Zone signature
  y += 4;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('ACCEPTATION DU CLIENT', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text('Mention manuscrite « Bon pour accord » — Date — Signature :', margin, y);
  y += 4;
  doc.setDrawColor('#9ca3af');
  doc.rect(margin, y, 80, 22);
  doc.rect(pageWidth - margin - 80, y, 80, 22);
  doc.setFontSize(7.5);
  doc.text('Date', margin + 2, y + 4);
  doc.text('Signature du client', pageWidth - margin - 78, y + 4);

  const arrayBuffer = doc.output('arraybuffer');
  const base64 = arrayBufferToBase64(arrayBuffer);
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
  const filename = `devis-${quote.reference}.pdf`;
  return { blob, base64, filename };
}

export function downloadAdminQuotePdf(quote: AdminQuote): void {
  const { blob, filename } = buildAdminQuotePdf(quote);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printAdminQuotePdf(quote: AdminQuote): void {
  const { blob } = buildAdminQuotePdf(quote);
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = `devis-${quote.reference}.pdf`;
    a.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export { STATUS_LABELS as ADMIN_QUOTE_STATUS_LABELS };
