import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { signCalendlyPayload, verifyCalendlySignature } from "./calendly-signature.ts";

const encoder = new TextEncoder();
const secret = "test-calendly-signing-key";
const body = encoder.encode('{"event":"invitee.created","payload":{"email":"a@b.fr"}}');
const now = 1797779522;

Deno.test("Calendly signature: accepte une signature valide", async () => {
  const header = await signCalendlyPayload(body, secret, now);
  assertEquals(await verifyCalendlySignature(header, body, secret, { nowSeconds: now }), true);
});

Deno.test("Calendly signature: rejette un corps modifié", async () => {
  const header = await signCalendlyPayload(body, secret, now);
  const tampered = encoder.encode('{"event":"invitee.created","payload":{"email":"x@b.fr"}}');
  assertEquals(await verifyCalendlySignature(header, tampered, secret, { nowSeconds: now }), false);
});

Deno.test("Calendly signature: rejette un mauvais secret", async () => {
  const header = await signCalendlyPayload(body, secret, now);
  assertEquals(await verifyCalendlySignature(header, body, "wrong-secret", { nowSeconds: now }), false);
});

Deno.test("Calendly signature: rejette un timestamp trop ancien", async () => {
  const header = await signCalendlyPayload(body, secret, now - 181);
  assertEquals(await verifyCalendlySignature(header, body, secret, { nowSeconds: now }), false);
});

Deno.test("Calendly signature: rejette un en-tête invalide ou absent", async () => {
  assertEquals(await verifyCalendlySignature(null, body, secret, { nowSeconds: now }), false);
  assertEquals(await verifyCalendlySignature("bad-header", body, secret, { nowSeconds: now }), false);
  assertEquals(await verifyCalendlySignature("t=abc,v1=deadbeef", body, secret, { nowSeconds: now }), false);
});
