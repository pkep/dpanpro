/** Matches the salted SHA-256 format used by existing application accounts. */
export async function hashPassword(password: string): Promise<string> {
  const toHex = (bytes: Uint8Array) =>
    Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password + saltHex),
  );
  return `${saltHex}:${toHex(new Uint8Array(digest))}`;
}