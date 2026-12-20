const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export interface CalendlySignatureOptions {
  toleranceSeconds?: number;
  nowSeconds?: number;
}

/**
 * Vérifie l'en-tête `Calendly-Webhook-Signature: t=<unix>,v1=<hex>`
 * avec HMAC-SHA256(secret, "<t>." + rawBody).
 * Doit recevoir le corps brut (bytes), avant tout JSON.parse.
 */
export async function verifyCalendlySignature(
  signatureHeader: string | null,
  rawBody: Uint8Array,
  secret: string,
  options: CalendlySignatureOptions = {},
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;

  const parts = new Map<string, string>();
  for (const piece of signatureHeader.split(",")) {
    const index = piece.indexOf("=");
    if (index === -1) continue;
    const key = piece.slice(0, index).trim();
    const value = piece.slice(index + 1).trim();
    if (key) parts.set(key, value);
  }

  const t = parts.get("t");
  const v1 = parts.get("v1");
  if (!t || !v1 || !/^\d+$/.test(t)) return false;

  const tolerance = options.toleranceSeconds ?? 180;
  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(t)) > tolerance) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const prefix = encoder.encode(`${t}.`);
  const signedData = new Uint8Array(prefix.length + rawBody.length);
  signedData.set(prefix, 0);
  signedData.set(rawBody, prefix.length);

  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, signedData));
  return timingSafeEqual(toHex(signature), v1.toLowerCase());
}

/** Génère une signature pour les tests / outils internes. */
export async function signCalendlyPayload(
  rawBody: Uint8Array,
  secret: string,
  timestampSeconds: number,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const prefix = encoder.encode(`${timestampSeconds}.`);
  const signedData = new Uint8Array(prefix.length + rawBody.length);
  signedData.set(prefix, 0);
  signedData.set(rawBody, prefix.length);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, signedData));
  return `t=${timestampSeconds},v1=${toHex(signature)}`;
}
