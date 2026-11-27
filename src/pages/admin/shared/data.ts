import { supabase } from '@/lib/supabase';

export type ProfileLite = { id: string; display_name: string; full_name: string | null; email: string | null; username: string | null; balance_sar: number };

export async function fetchProfiles(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const map: Record<string, ProfileLite> = {};
  if (!unique.length) return map;
  const { data, error } = await supabase.from('profiles').select('id, display_name, full_name, email, username, balance_sar').in('id', unique);
  if (error) throw error;
  for (const row of (data ?? []) as ProfileLite[]) map[row.id] = row;
  return map;
}

export function memberName(profile: ProfileLite | undefined) {
  if (!profile) return '—';
  return profile.full_name || profile.display_name || profile.email || '—';
}

export type AdminCounts = { accounts: number; deposits: number; withdrawals: number; subscriptions: number };

export async function fetchCounts(): Promise<AdminCounts> {
  const [accounts, deposits, withdrawals, subscriptions] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', 'pending'),
    supabase.from('deposit_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'info_requested']),
    supabase.from('withdrawal_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'under_review', 'approved', 'processing']),
    supabase.from('subscription_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  for (const result of [accounts, deposits, withdrawals, subscriptions]) if (result.error) throw result.error;
  return {
    accounts: accounts.count ?? 0,
    deposits: deposits.count ?? 0,
    withdrawals: withdrawals.count ?? 0,
    subscriptions: subscriptions.count ?? 0,
  };
}

export type TelegramStatus = { bot_token: boolean; owner_chat: boolean; webhook_secret: boolean } | null;

export async function fetchTelegramStatus(): Promise<TelegramStatus> {
  try {
    const { data, error } = await supabase.functions.invoke('notify-owner', { body: { event: 'status' } });
    if (error || !data || typeof data !== 'object' || !('telegram' in data)) return null;
    const tg = (data as { telegram: Record<string, unknown> }).telegram ?? {};
    return { bot_token: tg.bot_token === true, owner_chat: tg.owner_chat === true, webhook_secret: tg.webhook_secret === true };
  } catch {
    return null;
  }
}

export const actionLabels: Record<string, [string, string]> = {
  account_approve: ['اعتماد حساب', 'Account approved'],
  account_reject: ['رفض حساب', 'Account rejected'],
  account_suspend: ['إيقاف حساب', 'Account suspended'],
  account_reactivate: ['إعادة تفعيل حساب', 'Account reactivated'],
  role_admin: ['ترقية إلى مشرف', 'Promoted to admin'],
  role_member: ['إلغاء صلاحية مشرف', 'Demoted to member'],
  deposit_approve: ['اعتماد إيداع', 'Deposit approved'],
  deposit_reject: ['رفض إيداع', 'Deposit rejected'],
  deposit_request_info: ['طلب معلومات إيداع', 'Deposit info requested'],
  withdrawal_under_review: ['سحب قيد المراجعة', 'Withdrawal under review'],
  withdrawal_approved: ['اعتماد سحب', 'Withdrawal approved'],
  withdrawal_processing: ['سحب قيد التنفيذ', 'Withdrawal processing'],
  withdrawal_completed: ['إكمال سحب', 'Withdrawal completed'],
  withdrawal_rejected: ['رفض سحب', 'Withdrawal rejected'],
  subscription_approve: ['اعتماد اشتراك', 'Subscription approved'],
  subscription_reject: ['رفض اشتراك', 'Subscription rejected'],
  broadcast: ['إرسال إعلان', 'Announcement sent'],
};
