import { useEffect, useMemo, useRef, useState } from 'react';
import { Ban, CalendarClock, ChartLine, CheckCircle2, Crown, RotateCcw, Save, ShieldCheck, ShieldOff, XCircle } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatDate, formatMoney } from '@/lib/format';
import type { AdminAction, DepositRequest, LedgerEntry, Plan, Profile, SubscriptionRequest, WithdrawalRequest } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ErrorState, Spinner, StatusBadge } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { actionLabels } from '../shared/data';
import { DetailGrid, JsonCompact } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';

type Decision = 'approve' | 'reject' | 'suspend' | 'reactivate' | 'role_admin' | 'role_member'
  | 'sub_assign' | 'sub_activate' | 'sub_extend' | 'sub_set_expiry' | 'sub_cancel' | 'sub_reactivate';
type HistoryItem = { id: string; at: string; kind: string; title: string; status?: string; amount?: number; extra?: React.ReactNode };

const PERF_FIELDS_AR: Array<[string, string]> = [
  ['starting_balance', 'الرصيد الابتدائي'],
  ['profit_amount', 'مبلغ الربح'],
  ['profit_pct', 'نسبة الربح %'],
  ['loss_amount', 'مبلغ الخسارة'],
  ['performance_pct', 'نسبة الأداء %'],
  ['daily_pct', 'الأداء اليومي %'],
  ['weekly_pct', 'الأداء الأسبوعي %'],
  ['monthly_pct', 'الأداء الشهري %'],
  ['total_pct', 'الأداء الكلي %'],
];
type PerfDraft = Record<string, string>;

const EMPTY_PERF: PerfDraft = {
  starting_balance: '', profit_amount: '', profit_pct: '', loss_amount: '', performance_pct: '',
  daily_pct: '', weekly_pct: '', monthly_pct: '', total_pct: '',
};

const PERF_LABELS: Record<string, [string, string]> = {
  starting_balance: ['الرصيد الابتدائي', 'Starting balance'],
  profit_amount: ['الأرباح', 'Profit'],
  profit_pct: ['نسبة الربح', 'Profit %'],
  loss_amount: ['الخسائر', 'Losses'],
  performance_pct: ['الأداء', 'Performance'],
  daily_pct: ['يومي', 'Daily'],
  weekly_pct: ['أسبوعي', 'Weekly'],
  monthly_pct: ['شهري', 'Monthly'],
  total_pct: ['كلي', 'Total'],
};

export default function UserDetail({ userId, profile, onClose, onChanged }: { userId: string | null; profile: Profile | null; onClose: () => void; onChanged: () => void }) {
  const { t, lang } = useLang();
  const { profile: me } = useAuth();
  const { run } = useAdminAction();
  const [confirm, setConfirm] = useState<Decision | null>(null);

  const [perfDraft, setPerfDraft] = useState<PerfDraft>(EMPTY_PERF);
  const [expiryDate, setExpiryDate] = useState('');
  const [extendDays, setExtendDays] = useState('30');
  const [assignPlanId, setAssignPlanId] = useState<string | null>(null);

  const history = useQuery(async () => {
    if (!userId) return null;
    const [ledger, deposits, withdrawals, subs, audit, plans, perf, perfHist] = await Promise.all([
      supabase.from('account_ledger').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('deposit_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('withdrawal_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('subscription_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('admin_actions').select('*').eq('target_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('plans').select('*'),
      supabase.from('member_performance').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('member_performance_history').select('snapshot, created_at, note').eq('user_id', userId).order('created_at', { ascending: false }).limit(12),
    ]);
    const planList = must(plans) as Plan[];
    const planName = (id: string | null) => {
      const plan = planList.find((item) => item.id === id);
      return plan ? t(plan.name_ar, plan.name_en) : '—';
    };
    const items: HistoryItem[] = [
      ...(must(ledger) as LedgerEntry[]).map((row) => ({ id: `l-${row.id}`, at: row.created_at, kind: t('القيد', 'Ledger'), title: `${row.event_type}${row.reference ? ` · ${row.reference}` : ''}`, amount: Number(row.amount_sar) })),
      ...(must(deposits) as DepositRequest[]).map((row) => ({ id: `d-${row.id}`, at: row.created_at, kind: t('إيداع', 'Deposit'), title: row.reference, status: row.status, amount: Number(row.amount) })),
      ...(must(withdrawals) as WithdrawalRequest[]).map((row) => ({ id: `w-${row.id}`, at: row.created_at, kind: t('سحب', 'Withdrawal'), title: row.reference, status: row.status, amount: -Number(row.amount) })),
      ...(must(subs) as SubscriptionRequest[]).map((row) => ({ id: `s-${row.id}`, at: row.created_at, kind: t('اشتراك', 'Subscription'), title: planName(row.plan_id), status: row.status })),
      ...(must(audit) as AdminAction[]).map((row) => {
        const label = actionLabels[row.action];
        return { id: `a-${row.id}`, at: row.created_at, kind: t('إجراء إداري', 'Admin action'), title: `${label ? t(label[0], label[1]) : row.action} · ${row.actor_label}`, extra: <JsonCompact value={row.details} /> };
      }),
    ].sort((a, b) => b.at.localeCompare(a.at));
    const perfRow = (perf.data ?? null) as Record<string, number | string | null> | null;
    if (perfRow) {
      const next: PerfDraft = { ...EMPTY_PERF };
      for (const [key] of PERF_FIELDS_AR) next[key] = String(perfRow[key] ?? '');
      perfDraftRef.current = next;
    }
    return {
      items, planName: planName(profile?.plan_id ?? null), planList: (plans.data ?? []) as Plan[],
      perf: perfRow,
      perfHist: ((perfHist.data ?? []) as { snapshot: Record<string, unknown>; created_at: string; note: string | null }[]),
    };
  }, [userId, profile?.plan_id, profile?.account_status, profile?.role, lang]);
  const perfDraftRef = useRef<PerfDraft | null>(null);
  const planOptions = useMemo(() => ((history.data?.planList ?? []) as Plan[]).filter((p) => p.is_active), [history.data?.planList]);

  useEffect(() => {
    setExpiryDate('');
    setExtendDays('30');
  }, [userId]);

  const perfDraftFor = (): PerfDraft => {
    const saved = perfDraftRef.current;
    return saved && Object.values(perfDraft).every((v) => v === '') ? saved : perfDraft;
  };
  const perfValues = perfDraftFor();

  if (!userId || !profile) return null;
  const isSelf = me?.id === profile.id;
  const s = profile.account_status;

  const decide = async (decision: Decision, note: string) => {
    let ok = false;
    if (decision === 'sub_extend') {
      const days = Number(extendDays);
      ok = await subAction('extend', null, Number.isInteger(days) && days > 0 ? days : null, null, ['تم تمديد الاشتراك.', 'Subscription extended.']);
    } else if (decision === 'sub_set_expiry') {
      if (!expiryDate) return false;
      ok = await subAction('set_expiry', null, null, new Date(`${expiryDate}T00:00:00Z`).toISOString(), ['تم تحديد تاريخ الانتهاء.', 'Expiry date set.']);
    } else if (decision === 'sub_cancel') {
      ok = await subAction('cancel', null, null, null, ['تم إلغاء الاشتراك.', 'Subscription cancelled.']);
    } else if (decision === 'sub_reactivate') {
      ok = await subAction('reactivate', null, null, null, ['تمت إعادة تفعيل الاشتراك.', 'Subscription reactivated.']);
    } else if (decision === 'sub_assign') {
      if (!assignPlanId) return false;
      ok = await subAction('assign', assignPlanId, null, null, ['تم تعيين الباقة وتفعيلها.', 'Package assigned and activated.']);
    } else if (decision === 'sub_activate') {
      ok = await subAction('activate', profile.plan_id, null, null, ['تم التفعيل اليدوي.', 'Manually activated.']);
    } else if (decision.startsWith('role_')) {
      ok = await run(() => supabase.rpc('admin_set_role', { p_user_id: profile.id, p_role: decision === 'role_admin' ? 'admin' : 'member' }), t('تم تحديث الصلاحية.', 'Role updated.'));
    } else {
      ok = await run(() => supabase.rpc('admin_review_account', { p_user_id: profile.id, p_decision: decision, p_note: note || null }), t('تم تحديث حالة الحساب.', 'Account status updated.'));
    }
    if (ok) {
      onChanged();
      void history.reload();
    }
    return ok;
  };

  const meta: Record<Decision, { title: string; label: string; variant: 'primary' | 'danger' | 'success'; note: 'none' | 'optional' | 'required'; body: string }> = {
    approve: { title: t('اعتماد الحساب', 'Approve account'), label: t('اعتماد', 'Approve'), variant: 'success', note: 'optional', body: t('سيتمكن العضو من الدخول إلى لوحة العضو وسيصله إشعار.', 'The member will gain dashboard access and be notified.') },
    reject: { title: t('رفض الطلب', 'Reject request'), label: t('رفض', 'Reject'), variant: 'danger', note: 'required', body: t('اذكر سبباً واضحاً يظهر للعضو.', 'Give a clear reason that will be shown to the member.') },
    suspend: { title: t('إيقاف الحساب', 'Suspend account'), label: t('إيقاف', 'Suspend'), variant: 'danger', note: 'required', body: t('لن يتمكن العضو من استخدام اللوحة حتى إعادة التفعيل.', 'The member loses dashboard access until reactivated.') },
    reactivate: { title: t('إعادة التفعيل', 'Reactivate account'), label: t('إعادة التفعيل', 'Reactivate'), variant: 'success', note: 'optional', body: t('ستعود صلاحيات العضو كما كانت.', 'The member’s access will be restored.') },
    role_admin: { title: t('ترقية إلى مشرف', 'Promote to admin'), label: t('ترقية', 'Promote'), variant: 'danger', note: 'none', body: t('سيحصل هذا الحساب على صلاحيات إدارية كاملة، بما فيها اعتماد الأموال. تأكد من هويته.', 'This account will gain full admin rights, including approving funds. Verify their identity.') },
    role_member: { title: t('إلغاء صلاحية المشرف', 'Remove admin role'), label: t('إلغاء الصلاحية', 'Remove role'), variant: 'danger', note: 'none', body: t('سيعود الحساب إلى عضو عادي.', 'The account will return to a regular member.') },
    sub_assign: { title: t('تعيين باقة', 'Assign package'), label: t('تعيين', 'Assign'), variant: 'primary', note: 'optional', body: t('اختر الباقة من القائمة أدناه — سيُفعَّل الاشتراك فوراً وفق مدتها.', 'Pick a package below — the subscription activates immediately for its duration.') },
    sub_activate: { title: t('تفعيل يدوي', 'Manual activation'), label: t('تفعيل', 'Activate'), variant: 'success', note: 'optional', body: t('تفعيل الباقة الحالية يدوياً دون انتظار طلب شراء.', 'Manually activate the current plan without a purchase request.') },
    sub_extend: { title: t('تمديد الاشتراك', 'Extend subscription'), label: t('تمديد', 'Extend'), variant: 'primary', note: 'optional', body: t('أدخل عدد الأيام التي تريد إضافتها على تاريخ الانتهاء الحالي.', 'Enter the number of days to add to the current expiry date.') },
    sub_set_expiry: { title: t('تاريخ انتهاء مخصص', 'Custom expiry date'), label: t('حفظ التاريخ', 'Save date'), variant: 'primary', note: 'none', body: t('حدد تاريخ الانتهاء الجديد ليظهر في لوحة العضو فوراً.', 'Set a new expiry date that shows on the member dashboard immediately.') },
    sub_cancel: { title: t('إلغاء الاشتراك', 'Cancel subscription'), label: t('إلغاء الاشتراك', 'Cancel subscription'), variant: 'danger', note: 'optional', body: t('سينتهي الاشتراك فوراً وسيفقد العضو مزايا الباقة. يمكن إعادة تفعيله لاحقاً.', 'The subscription ends immediately and the member loses plan benefits. It can be reactivated later.') },
    sub_reactivate: { title: t('إعادة تفعيل اشتراك منتهٍ', 'Reactivate expired subscription'), label: t('إعادة التفعيل', 'Reactivate'), variant: 'success', note: 'optional', body: t('يعود الاشتراك نشطاً لمدة كاملة وفق مدة الباقة الحالية.', 'The subscription returns to active for a full period based on the current plan.') },
  };

  const actions: Array<[Decision, React.ReactNode]> = [];
  if (s === 'pending' || s === 'rejected') actions.push(['approve', <CheckCircle2 key="i" className="h-4 w-4" />]);
  if (s === 'pending' && !isSelf) actions.push(['reject', <XCircle key="i" className="h-4 w-4" />]);
  if (s === 'active' && !isSelf) actions.push(['suspend', <Ban key="i" className="h-4 w-4" />]);
  if (s === 'paused') actions.push(['reactivate', <RotateCcw key="i" className="h-4 w-4" />]);
  if (!isSelf) actions.push(profile.role === 'admin' ? ['role_member', <ShieldOff key="i" className="h-4 w-4" />] : ['role_admin', <ShieldCheck key="i" className="h-4 w-4" />]);

  const current = confirm ? meta[confirm] : null;

  const subAction = async (action: 'assign' | 'activate' | 'extend' | 'set_expiry' | 'cancel' | 'reactivate', planId: string | null, days: number | null, expiresAt: string | null, label: [string, string]) => {
    const ok = await run(() => supabase.rpc('admin_manage_subscription', {
      p_user_id: profile.id, p_action: action, p_plan_id: planId, p_days: days, p_expires_at: expiresAt,
    }), t(label[0], label[1]));
    if (ok) {
      onChanged();
      void history.reload();
    }
    return ok;
  };

  const perfDirty = useMemo(() => {
    const saved = history.data?.perf;
    if (!saved) return Object.values(perfDraft).some((v) => v !== '');
    return PERF_FIELDS_AR.some(([key]) => String(saved[key] ?? '') !== perfDraft[key]);
  }, [perfDraft, history.data?.perf]);

  const savePerf = async () => {
    const data: Record<string, number> = {};
    for (const [key] of PERF_FIELDS_AR) {
      const raw = perfDraft[key].trim();
      if (raw === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) return false;
      data[key] = value;
    }
    if (!Object.keys(data).length) return false;
    const ok = await run(() => supabase.rpc('admin_update_performance', { p_user_id: profile.id, p_data: data, p_note: null }),
      t('تم حفظ بيانات الأداء وتحديث لوحة العضو.', 'Performance saved and the member dashboard updated.'));
    if (ok) {
      onChanged();
      void history.reload();
    }
    return ok;
  };

  return (
    <>
      <Modal open onClose={onClose} title={profile.full_name || profile.display_name} wide>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={s} />
            {profile.role === 'admin' && <span className="rounded-full border border-burgundy-400/30 bg-burgundy-900/50 px-2.5 py-1 text-[11px] font-semibold text-burgundy-200">{t('مشرف', 'Admin')}</span>}
            {isSelf && <span className="text-xs text-silver-500">{t('(حسابك)', '(your account)')}</span>}
          </div>

          <div className="flex flex-wrap gap-2">
            {actions.map(([decision, icon]) => (
              <Button key={decision} size="sm" variant={meta[decision].variant === 'success' ? 'success' : decision.startsWith('role_') ? 'secondary' : 'danger'} icon={icon} onClick={() => setConfirm(decision)}>
                {meta[decision].label}
              </Button>
            ))}
          </div>

          <DetailGrid items={[
            [t('الاسم الكامل', 'Full name'), profile.full_name],
            [t('اسم العرض', 'Display name'), profile.display_name],
            [t('اسم المستخدم', 'Username'), profile.username ? <span dir="ltr">@{profile.username}</span> : null],
            [t('البريد الإلكتروني', 'Email'), <span dir="ltr">{profile.email}</span>],
            [t('الجوال', 'Phone'), profile.phone ? <span dir="ltr">{profile.country_code} {profile.phone}</span> : null],
            [t('الدولة', 'Country'), profile.country],
            [t('تاريخ الميلاد', 'Date of birth'), profile.date_of_birth ? formatDate(profile.date_of_birth, lang) : null],
            [t('تاريخ التسجيل', 'Registered'), formatDate(profile.created_at, lang, true)],
            [t('الرصيد', 'Balance'), <span className="font-display">{formatMoney(profile.balance_sar, lang)}</span>],
            [t('الباقة', 'Plan'), history.data?.planName ?? '—'],
            [t('الاشتراك', 'Subscription'), <StatusBadge status={profile.subscription_status} />],
            [t('ينتهي في', 'Expires'), formatDate(profile.subscription_expires_at, lang)],
            [t('آخر مراجعة', 'Last review'), formatDate(profile.reviewed_at, lang, true)],
            [t('ملاحظة المراجعة', 'Review note'), profile.review_note],
          ]} />

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-snow"><Crown className="h-4 w-4 text-champagne-300" />{t('إدارة الاشتراك', 'Subscription management')}</h3>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon={<CalendarClock className="h-4 w-4" />} onClick={() => setConfirm('sub_extend')}>{t('تمديد المدة', 'Extend duration')}</Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirm('sub_set_expiry')}>{t('تحديد تاريخ انتهاء مخصص', 'Set custom expiry')}</Button>
              {profile.subscription_status === 'active' && (
                <Button size="sm" variant="danger" onClick={() => setConfirm('sub_cancel')}>{t('إلغاء الاشتراك', 'Cancel subscription')}</Button>
              )}
              {(profile.subscription_status === 'expired' || profile.subscription_status === 'none') && (
                <Button size="sm" variant="success" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setConfirm('sub_reactivate')}>{t('إعادة تفعيل اشتراك منتهٍ', 'Reactivate expired')}</Button>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-snow"><ChartLine className="h-4 w-4 text-indigo-300" />{t('أداء العضو الفردي', 'Individual member performance')}</h3>
            <p className="mb-3 rounded-xl border hairline bg-white/[0.02] px-3 py-2 text-xs leading-6 text-silver-400">
              {t('بيانات تُدخلها الإدارة لهذا العضو وتظهر في لوحته مع وسم أنها مُدخلة إدارياً وليست نتائج موثقة. تُحفظ كل قيمة في سجل التحديثات.',
                'Owner-entered figures shown on this member\'s dashboard, clearly labelled as owner-entered rather than verified results. Every save is kept in history.')}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {PERF_FIELDS_AR.map(([key, ar]) => (
                <label key={key} className="block">
                  <span className="label">{t(ar, PERF_LABELS[key]?.[1] ?? key)}</span>
                  <input dir="ltr" inputMode="decimal" className="field font-mono text-xs" value={perfValues[key] ?? ''}
                    onChange={(e) => setPerfDraft((prev) => ({ ...prev, [key]: e.target.value }))} placeholder="0" />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button size="sm" icon={<Save className="h-4 w-4" />} disabled={!perfDirty} onClick={() => void savePerf()}>{t('حفظ الأداء', 'Save performance')}</Button>
              <Button size="sm" variant="ghost" disabled={!perfDirty} onClick={() => {
                const saved = history.data?.perf;
                const next: PerfDraft = { ...EMPTY_PERF };
                if (saved) for (const [key] of PERF_FIELDS_AR) next[key] = String(saved[key] ?? '');
                setPerfDraft(next);
              }}>{t('تراجع', 'Revert')}</Button>
              {history.data?.perf && <span className="text-xs text-silver-500">{t('آخر تحديث: ', 'Last updated: ')}{formatDate(String(history.data.perf.updated_at ?? ''), lang, true)}</span>}
            </div>
            {history.data?.perfHist.length ? (
              <ul className="mt-4 divide-y divide-white/[0.06] rounded-2xl border hairline">
                {history.data.perfHist.slice(0, 5).map((row, i) => (
                  <li key={`${row.created_at}-${i}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <span className="text-silver-300">{t('ربح', 'Profit')}: <span className="tabular-nums text-snow">{Number(row.snapshot.profit_amount ?? 0).toLocaleString('en-US')}</span></span>
                    <span className="text-silver-300">{t('الأداء', 'Perf')}: <span className="tabular-nums text-snow">{Number(row.snapshot.performance_pct ?? 0)}%</span></span>
                    {row.note && <span className="text-silver-500">{row.note}</span>}
                    <span className="text-silver-600">{formatDate(row.created_at, lang, true)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-snow">{t('سجل الحساب', 'Account history')}</h3>
            {history.loading ? <Spinner /> : history.error ? (
              <ErrorState message={t('تعذر تحميل السجل.', 'Could not load history.')} onRetry={history.reload} />
            ) : !history.data?.items.length ? (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-silver-500">{t('لا يوجد نشاط بعد.', 'No activity yet.')}</p>
            ) : (
              <ul className="divide-y divide-white/[0.06] rounded-2xl border hairline">
                {history.data.items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-snow"><span className="me-2 text-[10px] uppercase tracking-wider text-silver-500">{item.kind}</span>{item.title}</p>
                      {item.extra && <div className="mt-1">{item.extra}</div>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {item.amount !== undefined && <span className={`font-display text-sm ${item.amount >= 0 ? 'text-success-300' : 'text-danger-300'}`}>{formatMoney(item.amount, lang)}</span>}
                      {item.status && <StatusBadge status={item.status} />}
                      <span className="text-[11px] text-silver-500">{formatDate(item.at, lang, true)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmAction open={!!confirm} onClose={() => setConfirm(null)} title={current?.title ?? ''} body={current?.body}
        confirmLabel={current?.label ?? ''} variant={current?.variant} note={current?.note}
        onConfirm={(note) => (confirm ? decide(confirm, note) : Promise.resolve(false))}>
        {confirm === 'sub_assign' && (
          <label className="block">
            <span className="label">{t('الباقة', 'Package')}</span>
            <select className="field" value={assignPlanId ?? ''} onChange={(e) => setAssignPlanId(e.target.value || null)}>
              <option value="">—</option>
              {planOptions.map((plan) => (
                <option key={plan.id} value={plan.id}>{t(plan.name_ar, plan.name_en)} · {plan.duration_days} {t('يوم', 'days')}</option>
              ))}
            </select>
          </label>
        )}
        {confirm === 'sub_extend' && (
          <label className="block">
            <span className="label">{t('عدد الأيام', 'Number of days')}</span>
            <input dir="ltr" inputMode="numeric" className="field font-mono" value={extendDays} onChange={(e) => setExtendDays(e.target.value.replace(/[^0-9]/g, ''))} placeholder="30" />
          </label>
        )}
        {confirm === 'sub_set_expiry' && (
          <label className="block">
            <span className="label">{t('تاريخ الانتهاء', 'Expiry date')}</span>
            <input dir="ltr" type="date" className="field font-mono" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          </label>
        )}
      </ConfirmAction>
    </>
  );
}
