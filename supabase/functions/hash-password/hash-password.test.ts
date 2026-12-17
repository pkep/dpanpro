// hash-password.test.ts
// Test file for Supabase Edge Function
// Run with: deno test --allow-all hash-password.test.ts

import { assertEquals, assertExists } from "https://deno.land/std@0.208.0/assert/mod.ts";

// Mock implementations of the functions for testing
function uint8ArrayToHex(arr: Uint8Array): string {
  const encoder = new TextEncoder();
  const hexStr = Array.from(arr)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return hexStr;
}

async function computeHash(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + saltHex);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return uint8ArrayToHex(new Uint8Array(hashBuffer));
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = uint8ArrayToHex(salt);

  const hashHex = await computeHash(password, saltHex);

  return `${saltHex}:${hashHex}`;
}

async function verifyPassword(password: string, encodedPassword: string): Promise<boolean> {
  if (!encodedPassword || !encodedPassword.includes(":")) {
    return false;
  }

  const parts = encodedPassword.split(":", 2);
  const saltHex = parts[0];
  const storedHash = parts[1];

  const computedHash = await computeHash(password, saltHex);

  return constantTimeEquals(storedHash, computedHash);
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// Tests
Deno.test("uint8ArrayToHex should convert to lowercase hex", () => {
  const bytes = new Uint8Array([0xAB, 0xCD, 0xEF, 0x01]);
  const result = uint8ArrayToHex(bytes);
  assertEquals(result, "abcdef01");
});

Deno.test("hashPassword should return saltHex:hashHex format", async () => {
  const password = "TestPassword123";
  const encoded = await hashPassword(password);

  const parts = encoded.split(":");
  assertEquals(parts.length, 2, "Should have 2 parts separated by ':'");
  assertEquals(parts[0].length, 32, "Salt should be 32 hex chars");
  assertEquals(parts[1].length, 64, "Hash should be 64 hex chars");
});

Deno.test("verifyPassword should verify correct password", async () => {
  const password = "CorrectPassword123";
  const encoded = await hashPassword(password);
  const matches = await verifyPassword(password, encoded);

  assertEquals(matches, true, "Should verify correct password");
});

Deno.test("verifyPassword should reject incorrect password", async () => {
  const correctPassword = "CorrectPassword123";
  const wrongPassword = "WrongPassword456";
  const encoded = await hashPassword(correctPassword);
  const matches = await verifyPassword(wrongPassword, encoded);

  assertEquals(matches, false, "Should reject incorrect password");
});

Deno.test("verifyPassword should reject null encoded password", async () => {
  const password = "TestPassword";
  const matches = await verifyPassword(password, "");

  assertEquals(matches, false, "Should reject null/empty encoded password");
});

Deno.test("verifyPassword should reject malformed encoded password", async () => {
  const password = "TestPassword";
  const matches = await verifyPassword(password, "nocolonseparator");

  assertEquals(matches, false, "Should reject malformed encoded password");
});

Deno.test("Each hashing should produce different salt", async () => {
  const password = "SamePassword";
  const encoded1 = await hashPassword(password);
  const encoded2 = await hashPassword(password);

  // Should be different (different salts)
  assertEquals(encoded1 === encoded2, false, "Different hashes should have different salts");

  // But both should verify the password
  const matches1 = await verifyPassword(password, encoded1);
  const matches2 = await verifyPassword(password, encoded2);

  assertEquals(matches1, true, "First hash should verify");
  assertEquals(matches2, true, "Second hash should verify");
});

Deno.test("Should handle special characters in password", async () => {
  const password = "P@ssw0rd!#$%^&*()_+-=[]{}|;:',.<>?/";
  const encoded = await hashPassword(password);
  const matches = await verifyPassword(password, encoded);

  assertEquals(matches, true, "Should handle special characters");
});

Deno.test("Should handle Unicode characters in password", async () => {
  const password = "Pässwörd123ñ中文";
  const encoded = await hashPassword(password);
  const matches = await verifyPassword(password, encoded);

  assertEquals(matches, true, "Should handle Unicode characters");
});

Deno.test("Should handle empty password", async () => {
  const password = "";
  const encoded = await hashPassword(password);
  const matches = await verifyPassword(password, encoded);

  assertEquals(matches, true, "Should handle empty password");
});

Deno.test("Should handle very long password", async () => {
  const password = "x".repeat(10000);
  const encoded = await hashPassword(password);
  const matches = await verifyPassword(password, encoded);

  assertEquals(matches, true, "Should handle very long password");
});

Deno.test("Hex encoding should be lowercase only", async () => {
  const password = "TestPassword";
  const encoded = await hashPassword(password);
  const parts = encoded.split(":");

  // Check that hex is lowercase
  const saltHex = parts[0];
  const hashHex = parts[1];

  const isLowercaseHex = (hex: string) => /^[a-f0-9]+$/.test(hex);

  assertEquals(isLowercaseHex(saltHex), true, "Salt should be lowercase hex");
  assertEquals(isLowercaseHex(hashHex), true, "Hash should be lowercase hex");
});

Deno.test("constantTimeEquals should detect differences", () => {
  const result1 = constantTimeEquals("abc", "abc");
  const result2 = constantTimeEquals("abc", "abd");

  assertEquals(result1, true, "Equal strings should return true");
  assertEquals(result2, false, "Different strings should return false");
});

Deno.test("constantTimeEquals should reject different lengths", () => {
  const result = constantTimeEquals("abc", "abcd");
  assertEquals(result, false, "Different lengths should return false");
});

