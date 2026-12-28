import type { B2bPortalIntervention, B2bTestIntervention } from '@/services/interfaces/b2b.interface';

export function testInterventionToPortal(t: B2bTestIntervention): B2bPortalIntervention {
  return {
    id: t.id,
    createdAt: t.createdAt,
    completedAt: null,
    trackingCode: t.reference,
    category: t.category,
    status: 'test',
    title: t.title,
    description: t.description,
    address: t.address,
    city: t.city,
    postalCode: t.postalCode,
    estimatedPrice: t.prixMax ?? t.prixMin ?? null,
    finalPrice: null,
    quotePdfUrl: null,
    invoicePdfUrl: null,
    b2bInvoiceId: null,
    b2bInvoiceNumber: null,
    b2bInvoicePdfUrl: null,
    clientFirstName: t.clientFirstName,
    clientLastName: t.clientLastName,
    b2bOrderReference: t.b2bOrderReference,
    b2bSiteId: t.b2bSiteId,
    b2bSiteName: t.b2bSiteName,
    b2bReport: null,
    b2bNote: null,
    b2bInvoiceStatus: null,
    priority: t.priority,
  };
}
