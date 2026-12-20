import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authErrorStatus, requireB2bPartner } from "../_shared/b2b-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ACTIVE_STATUSES = new Set([
  "new",
  "dispatching",
  "scheduled_assigned",
  "assigned",
  "on_route",
  "arrived",
  "in_progress",
  "suspended",
]);

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function dueDateFor(periodStart: string | null, periodEnd: string | null): string | null {
  const base = periodEnd || periodStart;
  if (!base) return null;
  const d = new Date(`${base}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 3))
    .toISOString().slice(0, 10);
}

function isoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function mondayOfWeek(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1);
  return d;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { partner } = await requireB2bPartner(req, supabase);

    const { data: interventionRows, error: interventionsError } = await supabase
      .from("interventions")
      .select("id, tracking_code, b2b_order_reference, title, category, status, city, priority, created_at, completed_at, accepted_at, response_time_seconds, final_price, estimated_price")
      .eq("b2b_partner_id", partner.id)
      .order("created_at", { ascending: false });
    if (interventionsError) throw interventionsError;
    const interventions = interventionRows ?? [];

    const { data: invoiceRows, error: invoicesError } = await supabase
      .from("b2b_invoices")
      .select("id, number, period_start, period_end, status, total_ht, total_ttc, created_at")
      .eq("partner_id", partner.id)
      .order("created_at", { ascending: false });
    if (invoicesError) throw invoicesError;
    const invoices = invoiceRows ?? [];

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    let activeInterventions = 0;
    let urgentToday = 0;
    let completedThisMonth = 0;
    let committedCurrent = 0;
    let committedPrev = 0;
    const responseCurrent: number[] = [];
    const responsePrev: number[] = [];

    const responseSecondsOf = (i: Record<string, unknown>): number | null => {
      if (typeof i.response_time_seconds === "number" && i.response_time_seconds > 0) {
        return i.response_time_seconds;
      }
      const created = typeof i.created_at === "string" ? new Date(i.created_at).getTime() : NaN;
      const accepted = typeof i.accepted_at === "string" ? new Date(i.accepted_at).getTime() : NaN;
      if (Number.isFinite(created) && Number.isFinite(accepted) && accepted >= created) {
        return Math.round((accepted - created) / 1000);
      }
      return null;
    };

    for (const i of interventions) {
      const status = String(i.status ?? "").replace("new_", "new");
      const created = new Date(String(i.created_at));
      if (ACTIVE_STATUSES.has(status)) activeInterventions++;
      if (
        status !== "cancelled" &&
        i.priority === "urgent" &&
        created >= todayStart &&
        created < todayEnd
      ) {
        urgentToday++;
      }
      if (i.completed_at) {
        const completed = new Date(String(i.completed_at));
        if (completed >= monthStart && completed < nextMonthStart) completedThisMonth++;
      }
      const amount = num(i.final_price ?? i.estimated_price);
      if (status !== "cancelled") {
        if (created >= monthStart && created < nextMonthStart) committedCurrent += amount;
        else if (created >= prevMonthStart && created < monthStart) committedPrev += amount;
      }
      const response = responseSecondsOf(i);
      if (response !== null) {
        if (created >= monthStart && created < nextMonthStart) responseCurrent.push(response);
        else if (created >= prevMonthStart && created < monthStart) responsePrev.push(response);
      }
    }

    const avg = (arr: number[]): number | null =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length / 60 : null;
    const avgCurrent = avg(responseCurrent);
    const avgPrev = avg(responsePrev);
    const avgResponseDeltaMinutes =
      avgCurrent !== null && avgPrev !== null ? Math.round(avgCurrent - avgPrev) : null;

    const unpaid = invoices.filter((inv) => inv.status === "sent");
    const unpaidInvoicesAmount = unpaid.reduce((sum, inv) => sum + num(inv.total_ttc), 0);
    const committedDeltaPercent =
      committedPrev > 0 ? Math.round(((committedCurrent - committedPrev) / committedPrev) * 100) : null;

    const currentMonday = mondayOfWeek(now);
    const activity: Array<{ weekLabel: string; weekStart: string; count: number }> = [];
    const completedDates = interventions
      .filter((i) => i.completed_at)
      .map((i) => new Date(String(i.completed_at)));

    for (let k = 7; k >= 0; k--) {
      const start = new Date(currentMonday.getTime() - k * 7 * 86400000);
      const end = new Date(start.getTime() + 7 * 86400000);
      const count = completedDates.filter((d) => d >= start && d < end).length;
      activity.push({
        weekLabel: `S${isoWeekNumber(start)}`,
        weekStart: start.toISOString().slice(0, 10),
        count,
      });
    }

    return json({
      activeInterventions,
      urgentToday,
      completedThisMonth,
      avgResponseMinutes: avgCurrent !== null ? Math.round(avgCurrent) : null,
      avgResponseDeltaMinutes,
      unpaidInvoicesAmount,
      unpaidInvoicesCount: unpaid.length,
      committedAmountHt: Math.round(committedCurrent * 100) / 100,
      committedDeltaPercent,
      activity,
      latestInterventions: interventions.slice(0, 5).map((i) => ({
        id: i.id,
        reference: i.tracking_code || i.b2b_order_reference || String(i.id).slice(0, 8).toUpperCase(),
        title: i.title || i.category || "Intervention",
        city: i.city,
        status: String(i.status ?? "").replace("new_", "new"),
        createdAt: i.created_at,
        completedAt: i.completed_at,
      })),
      latestInvoices: invoices.slice(0, 3).map((inv) => ({
        id: inv.id,
        number: inv.number,
        periodStart: inv.period_start,
        periodEnd: inv.period_end,
        status: inv.status,
        totalHt: num(inv.total_ht),
        totalTtc: num(inv.total_ttc),
        dueDate: dueDateFor(inv.period_start, inv.period_end),
      })),
    });
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("b2b-dashboard error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
