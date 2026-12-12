import { supabase } from '@/integrations/supabase/client';

/**
 * Best-effort SMS notification to dispatched technicians after a cancellation.
 * The edge function deduplicates via `intervention_cancellation_sms`.
 */
export async function notifyTechnicianCancellation(
  interventionId: string,
  actorUserId?: string | null,
): Promise<void> {
  try {
    let actor = actorUserId ?? null;
    if (!actor) {
      const { data } = await supabase.auth.getUser();
      actor = data.user?.id ?? null;
    }
    const { error } = await supabase.functions.invoke('notify-technician-cancellation', {
      body: { interventionId, actorUserId: actor },
    });
    if (error) {
      console.error('notify-technician-cancellation failed:', error);
    }
  } catch (error) {
    console.error('notify-technician-cancellation error:', error);
  }
}
