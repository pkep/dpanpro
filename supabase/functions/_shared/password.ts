import { encode } from "https://deno.land/std@0.168.0/encoding/hex.ts";

function uint8ArrayToHex(arr: Uint8Array): string {
  return new TextDecoder().decode(encode(arr));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = uint8ArrayToHex(salt);
  const data = new TextEncoder().encode(password + saltHex);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return `${saltHex}:${uint8ArrayToHex(new Uint8Array(hashBuffer))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [saltHex, expected] = storedHash.split(":");
  if (!saltHex || !expected) return false;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password + saltHex),
  );
  return uint8ArrayToHex(new Uint8Array(digest)) === expected;
}
