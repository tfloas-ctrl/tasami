import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Profile, AppNotification, DepositRequest, LedgerEntry, Plan, SubscriptionRequest, WithdrawalRequest } from '@/lib/types';

export type ProgressRow = { module_key: string; completed: boolean; saved: boolean };
export type MemberPerf = Record<string, number | string | null>;
export type PerfHistoryRow = { id: string; snapshot: Record<string, number | string | null>; created_at: string; note: string | null };
export type MemberMessageRow = { id: string; direction: 'in' | 'out'; body: string; created_at: string; read_by_member_at?: string | null };

export const OPEN_WITHDRAWAL = ['pending', 'under_review', 'approved', 'processing'];
export const OPEN_DEPOSIT = ['pending', 'info_requested'];

const num = (value: unknown) => Number(value ?? 0) || 0;

export function useMemberDataLoader() {
  const { session, profile: authProfile } = useAuth();
  const uid = session?.user.id ?? null;
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [perf, setPerf] = useState<MemberPerf | null>(null);
  const [perfHistory, setPerfHistory] = useState<PerfHistoryRow[]>([]);
  const [messages, setMessages] = useState<MemberMessageRow[]>([]);
  const [liveProfile, setLiveProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reloadNotifications = useCallback(async () => {
    if (!uid) return;
    const { data, error: err } = await supabase.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100);
    if (err) throw err;
    setNotifications((data ?? []) as AppNotification[]);
  }, [uid]);

  const reloadRequests = useCallback(async () => {
    if (!uid) return;
    const [l, d, w, s] = await Promise.all([
      supabase.from('account_ledger').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(2000),
      supabase.from('deposit_requests').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(200),
      supabase.from('withdrawal_requests').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(200),
      supabase.from('subscription_requests').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
    ]);
    const failed = [l, d, w, s].find((r) => r.error);
    if (failed?.error) throw failed.error;
    setLedger(((l.data ?? []) as LedgerEntry[]).map((e) => ({ ...e, amount_sar: num(e.amount_sar), balance_after_sar: num(e.balance_after_sar) })));
    setDeposits(((d.data ?? []) as DepositRequest[]).map((e) => ({ ...e, amount: num(e.amount) })));
    setWithdrawals(((w.data ?? []) as WithdrawalRequest[]).map((e) => ({ ...e, amount: num(e.amount), fee: num(e.fee) })));
    setSubscriptions((s.data ?? []) as SubscriptionRequest[]);
  }, [uid]);

  const reloadProfile = useCallback(async () => {
    if (!uid) return;
    const { data, error: err } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (err) throw err;
    if (data) setLiveProfile(data as Profile);
  }, [uid]);

  const reloadProgress = useCallback(async () => {
    if (!uid) return;
    const { data, error: err } = await supabase.from('education_progress').select('module_key, completed, saved').eq('user_id', uid);
    if (err) throw err;
    setProgress((data ?? []) as ProgressRow[]);
  }, [uid]);

  const reloadPerf = useCallback(async () => {
    if (!uid) return;
    const [perfQ, histQ, msgQ] = await Promise.all([
      supabase.from('member_performance').select('*').eq('user_id', uid).maybeSingle(),
      supabase.from('member_performance_history').select('id, snapshot, created_at, note').eq('user_id', uid).order('created_at', { ascending: false }).limit(60),
      supabase.from('member_messages').select('id, direction, body, created_at, read_by_member_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
    ]);
    const failed = [perfQ, histQ, msgQ].find((r) => r.error);
    if (failed?.error) throw failed.error;
    setPerf((perfQ.data ?? null) as MemberPerf | null);
    setPerfHistory(((histQ.data ?? []) as PerfHistoryRow[]).map((row) => ({ ...row, snapshot: row.snapshot ?? {} })));
    setMessages((msgQ.data ?? []) as MemberMessageRow[]);
  }, [uid]);

  const reloadPlans = useCallback(async () => {
    const { data, error: err } = await supabase.from('plans').select('*').order('sort_order', { ascending: true });
    if (err) throw err;
    setPlans(((data ?? []) as Plan[]).map((p) => ({ ...p, price: p.price === null ? null : num(p.price) })));
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      await Promise.all([reloadRequests(), reloadNotifications(), reloadProgress(), reloadPlans(), reloadProfile(), reloadPerf()]);
    } catch (cause) {
      console.error('member data load failed', cause);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [reloadRequests, reloadNotifications, reloadProgress, reloadPlans, reloadProfile, reloadPerf]);

  const refreshAfterAction = useCallback(async () => {
    try {
      await Promise.all([reloadRequests(), reloadNotifications(), reloadProfile(), reloadPerf()]);
    } catch (cause) {
      console.error('member data refresh failed', cause);
    }
  }, [reloadRequests, reloadNotifications, reloadProfile, reloadPerf]);

  const markMessagesRead = useCallback(async () => {
    if (!uid) return;
    const unreadIds = messages.filter((m) => m.direction === 'out' && !m.read_by_member_at).map((m) => m.id);
    if (!unreadIds.length) return;
    const now = new Date().toISOString();
    setMessages((list) => list.map((m) => (unreadIds.includes(m.id) ? { ...m, read_by_member_at: now } : m)));
    const { error: err } = await supabase.from('member_messages').update({ read_by_member_at: now }).in('id', unreadIds).eq('direction', 'out');
    if (err) console.error('mark messages read failed', err);
  }, [uid, messages]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const markRead = useCallback(async (id: string) => {
    const now = new Date().toISOString();
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read_at: n.read_at ?? now } : n)));
    const { error: err } = await supabase.from('notifications').update({ read_at: now }).eq('id', id);
    if (err) {
      console.error('mark read failed', err);
      void reloadNotifications().catch(() => undefined);
      return false;
    }
    return true;
  }, [reloadNotifications]);

  const markAllRead = useCallback(async () => {
    const { error: err } = await supabase.rpc('mark_all_notifications_read');
    if (err) {
      console.error('mark all read failed', err);
      return false;
    }
    const now = new Date().toISOString();
    setNotifications((list) => list.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    return true;
  }, []);

  const profile = liveProfile ?? authProfile;

  const derived = useMemo(() => {
    const balance = num(profile?.balance_sar);
    const held = withdrawals.filter((w) => OPEN_WITHDRAWAL.includes(w.status)).reduce((sum, w) => sum + w.amount + w.fee, 0);
    const pendingDeposits = deposits.filter((d) => OPEN_DEPOSIT.includes(d.status)).reduce((sum, d) => sum + d.amount, 0);
    const unread = notifications.filter((n) => !n.read_at).length;
    const currentPlan = plans.find((p) => p.id === profile?.plan_id) ?? null;
    const pendingSubscription = subscriptions.find((s) => s.status === 'pending') ?? null;
    return { balance, held, available: Math.max(0, balance - held), pendingDeposits, unread, currentPlan, pendingSubscription };
  }, [profile, withdrawals, deposits, notifications, plans, subscriptions]);

  return {
    profile, ledger, deposits, withdrawals, subscriptions, notifications, plans, progress, loading, error, derived,
    perf, perfHistory, messages, reloadPerf, markMessagesRead,
    reload, refreshAfterAction, reloadNotifications, markRead, markAllRead,
  };
}

export type MemberData = ReturnType<typeof useMemberDataLoader> & {
  me: Profile;
  openDeposit: () => void;
  openWithdraw: () => void;
};

export const MemberDataContext = createContext<MemberData | null>(null);

export function useMemberData() {
  const context = useContext(MemberDataContext);
  if (!context) throw new Error('useMemberData must be used inside DashboardPage');
  return context;
}
