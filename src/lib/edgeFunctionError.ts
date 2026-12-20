/**
 * Extrait le message d'erreur explicite renvoyé par une Edge Function
 * (`{ error: "..." }` ou `{ message: "..." }`) pour l'afficher tel quel dans un toast.
 * Les messages techniques Supabase non explicites sont remplacés par un message générique.
 */
export async function toExplicitEdgeError(error: unknown): Promise<Error> {
  const response = (error as { context?: Response } | null)?.context;
  let explicitMessage: string | null = null;

  if (response) {
    try {
      const data = await response.clone().json() as { error?: unknown; message?: unknown };
      const candidate = typeof data?.error === 'string'
        ? data.error
        : typeof data?.message === 'string'
          ? data.message
          : null;
      if (candidate && candidate.trim()) explicitMessage = candidate.trim();
    } catch {
      // Corps non JSON : on tente le texte brut ci-dessous.
    }

    if (!explicitMessage) {
      try {
        const text = (await response.clone().text()).trim();
        if (text && text.length <= 300 && !text.startsWith('<')) explicitMessage = text;
      } catch {
        // ignore
      }
    }
  }

  if (explicitMessage) return new Error(explicitMessage);

  const fallback = error instanceof Error ? error.message : String(error ?? '');
  if (!fallback || /non-2xx|Edge Function|FunctionsHttpError|FunctionsFetchError|Failed to fetch/i.test(fallback)) {
    return new Error('Une erreur est survenue. Veuillez réessayer.');
  }
  return new Error(fallback);
}
