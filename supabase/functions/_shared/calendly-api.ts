interface CalendlyEventType {
  uri: string;
  name?: string;
  duration?: number;
  scheduling_url?: string;
  active?: boolean;
}

const eventTypeCache = new Map<string, { value: CalendlyEventType; expiresAt: number }>();

function token(): string {
  const value = Deno.env.get("CALENDLY_API_TOKEN");
  if (!value) throw new Error("CALENDLY_API_TOKEN non configuré");
  return value;
}

function normalizeUrl(value: string): string {
  return value.trim().replace(/\/+$/, "").toLowerCase();
}

async function calendlyRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`https://api.calendly.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = (data as { message?: string; title?: string } | null)?.message
      || (data as { title?: string } | null)?.title
      || `Calendly HTTP ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function resolveCalendlyEventType(configuredUrl: string): Promise<CalendlyEventType> {
  const configured = normalizeUrl(configuredUrl);
  const cached = eventTypeCache.get(configured);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const me = await calendlyRequest<{ resource: { uri: string; scheduling_url?: string; current_organization?: string } }>("/users/me");
  const userUri = me.resource.uri;
  const data = await calendlyRequest<{ collection: CalendlyEventType[] }>(
    `/event_types?user=${encodeURIComponent(userUri)}&active=true&count=100`,
  );
  const eventTypes = (data.collection ?? []).filter((item) => item.uri);
  const exact = eventTypes.find((item) => item.scheduling_url && normalizeUrl(item.scheduling_url) === configured);
  const matching = eventTypes
    .filter((item) => item.scheduling_url && (configured === normalizeUrl(item.scheduling_url)
      || normalizeUrl(item.scheduling_url).startsWith(`${configured}/`)
      || configured.startsWith(`${normalizeUrl(item.scheduling_url)}/`)))
    .sort((a, b) => Number(b.duration === 60) - Number(a.duration === 60));
  const chosen = exact ?? matching[0] ?? eventTypes.find((item) => item.duration === 60) ?? eventTypes[0];
  if (!chosen) throw new Error("Aucun event type Calendly actif trouvé");

  eventTypeCache.set(configured, { value: chosen, expiresAt: Date.now() + 5 * 60 * 1000 });
  return chosen;
}

export async function getCalendlyAvailableSlots(configuredUrl: string, days = 14): Promise<{
  eventType: CalendlyEventType;
  slots: Array<{ startTime: string; schedulingUrl?: string }>;
}> {
  const eventType = await resolveCalendlyEventType(configuredUrl);
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 1000);
  const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const query = new URLSearchParams({
    event_type: eventType.uri,
    start_time: start.toISOString(),
    end_time: end.toISOString(),
  });
  const data = await calendlyRequest<{
    collection: Array<{ status: string; start_time: string; scheduling_url?: string }>;
  }>(`/event_type_available_times?${query.toString()}`);
  const slots = (data.collection ?? [])
    .filter((slot) => slot.status === "available" && slot.start_time)
    .map((slot) => ({ startTime: slot.start_time, schedulingUrl: slot.scheduling_url }))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  return { eventType, slots };
}

export interface CreateCalendlyInviteeInput {
  startTime: string;
  timezone: string;
  email: string;
  firstName: string;
  lastName: string;
}

export async function createCalendlyInvitee(
  configuredUrl: string,
  input: CreateCalendlyInviteeInput,
): Promise<{
  eventType: CalendlyEventType;
  inviteeUri: string;
  eventUri: string | null;
  scheduledAt: string;
  timezone: string;
  calendarUrl: string | null;
}> {
  const eventType = await resolveCalendlyEventType(configuredUrl);
  const fullName = `${input.firstName} ${input.lastName}`.trim();
  const data = await calendlyRequest<{
    resource: { uri: string; event?: string; timezone?: string };
  }>("/invitees", {
    method: "POST",
    body: JSON.stringify({
      event_type: eventType.uri,
      start_time: input.startTime,
      invitee: {
        email: input.email,
        timezone: input.timezone,
        name: fullName,
        first_name: input.firstName,
        last_name: input.lastName,
      },
    }),
  });
  const invitee = data.resource;
  const duration = Number(eventType.duration ?? 60);
  const start = new Date(input.startTime);
  const end = new Date(start.getTime() + duration * 60 * 1000);
  const calendarUrl = buildGoogleCalendarUrl(start, end);

  return {
    eventType,
    inviteeUri: invitee.uri,
    eventUri: invitee.event ?? null,
    scheduledAt: start.toISOString(),
    timezone: invitee.timezone || input.timezone,
    calendarUrl,
  };
}

export function buildGoogleCalendarUrl(start: Date, end: Date): string {
  const compact = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Démo Dépan.Pro",
    dates: `${compact(start)}/${compact(end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function formatCalendlyDate(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone || "Europe/Paris",
  }).format(new Date(iso));
}
