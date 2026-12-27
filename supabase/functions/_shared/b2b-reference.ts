export function generateB2bReference(prefix: "CNT" | "DEMO" | "B2B"): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}
