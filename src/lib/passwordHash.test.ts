import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "../../supabase/functions/_shared/password.ts";

describe("existing account password format", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("preserves salted SHA-256 compatibility with account verification", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const password = "MotDePasseFictif-é123!";
    const encoded = await hashPassword(password);
    expect(encoded).toMatch(/^[a-f0-9]{32}:[a-f0-9]{64}$/);
    const [salt, hash] = encoded.split(":");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password + salt));
    const expected = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    expect(hash).toBe(expected);
    expect(await hashPassword(password)).not.toBe(encoded);
  });
});