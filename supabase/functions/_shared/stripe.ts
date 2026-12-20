export interface StripeResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

function appendParams(params: URLSearchParams, prefix: string, value: unknown): void {
  if (value === undefined || value === null) return;
  if (typeof value === "object" && !Array.isArray(value)) {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      appendParams(params, `${prefix}[${key}]`, nested);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) appendParams(params, `${prefix}[]`, item);
    return;
  }
  params.append(prefix, String(value));
}

export async function stripeRequest<T = Record<string, unknown>>(
  path: string,
  method: "GET" | "POST",
  body?: Record<string, unknown>,
): Promise<StripeResult<T>> {
  const secretKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!secretKey) {
    return { ok: false, status: 500, data: null, error: "STRIPE_SECRET_KEY non configuré" };
  }

  const params = new URLSearchParams();
  if (body) {
    for (const [key, value] of Object.entries(body)) appendParams(params, key, value);
  }

  const url = `https://api.stripe.com/v1${path}${method === "GET" && params.toString() ? `?${params.toString()}` : ""}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    ...(method === "POST" ? { body: params.toString() } : {}),
  });

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      (data as { error?: { message?: string } } | null)?.error?.message ||
      `Stripe HTTP ${response.status}`;
    return { ok: false, status: response.status, data: data as T | null, error: message };
  }
  return { ok: true, status: response.status, data: data as T };
}
