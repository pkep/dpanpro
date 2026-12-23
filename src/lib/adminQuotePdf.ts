function base64ToBlob(base64: string, mime = 'application/pdf'): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function downloadPdfBase64(base64: string, filename: string): void {
  const url = URL.createObjectURL(base64ToBlob(base64));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'devis.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function openPdfBase64(base64: string): void {
  const url = URL.createObjectURL(base64ToBlob(base64));
  const win = window.open(url, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'devis.pdf';
    a.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
