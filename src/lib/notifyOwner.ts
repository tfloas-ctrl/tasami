import { supabase } from '@/lib/supabase';

export type OwnerEvent = 'registration' | 'deposit' | 'withdrawal' | 'subscription';

/** Asks the server to alert the owner on Telegram. Failure never blocks the member's flow. */
export async function notifyOwner(event: OwnerEvent, id: string) {
  try {
    const { error } = await supabase.functions.invoke('notify-owner', { body: { event, id } });
    if (error) console.error('owner notification failed', error);
  } catch (cause) {
    console.error('owner notification failed', cause);
  }
}
