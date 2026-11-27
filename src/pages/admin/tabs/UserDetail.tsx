import { useState } from 'react';
import { Ban, CheckCircle2, RotateCcw, ShieldCheck, ShieldOff, XCircle } from 'lucide-react';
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

type Decision = 'approve' | 'reject' | 'suspend' | 'reactivate' | 'role_admin' | 'role_member';
type HistoryItem = { id: string; at: string; kind: string; title: string; status?: string; amount?: number; extra?: React.ReactNode };

export default function UserDetail({ userId, profile, onClose, onChanged }: { userId: string | null; profile: Profile | null; onClose: () => void; onChanged: () => void }) {
  const { t, lang } = useLang();
  const { profile: me } = useAuth();
  const { run } = useAdminAction();
  const [confirm, setConfirm] = useState<Decision | null>(null);

  const history = useQuery(async () => {
    if (!userId) return null;
    const [ledger, deposits, withdrawals, subs, audit, plans] = await Promise.all([
      supabase.from('account_ledger').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('deposit_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('withdrawal_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('subscription_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('admin_actions').select('*').eq('target_id', userId).order('created_at', { ascending: false }).limit(50),
      supabase.from('plans').select('*'),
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
    return { items, planName: planName(profile?.plan_id ?? null) };
  }, [userId, profile?.plan_id, profile?.account_status, profile?.role, lang]);

  if (!userId || !profile) return null;
  const isSelf = me?.id === profile.id;
  const s = profile.account_status;

  const decide = async (decision: Decision, note: string) => {
    const ok = decision.startsWith('role_')
      ? await run(() => supabase.rpc('admin_set_role', { p_user_id: profile.id, p_role: decision === 'role_admin' ? 'admin' : 'member' }), t('تم تحديث الصلاحية.', 'Role updated.'))
      : await run(() => supabase.rpc('admin_review_account', { p_user_id: profile.id, p_decision: decision, p_note: note || null }), t('تم تحديث حالة الحساب.', 'Account status updated.'));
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
  };

  const actions: Array<[Decision, React.ReactNode]> = [];
  if (s === 'pending' || s === 'rejected') actions.push(['approve', <CheckCircle2 key="i" className="h-4 w-4" />]);
  if (s === 'pending' && !isSelf) actions.push(['reject', <XCircle key="i" className="h-4 w-4" />]);
  if (s === 'active' && !isSelf) actions.push(['suspend', <Ban key="i" className="h-4 w-4" />]);
  if (s === 'paused') actions.push(['reactivate', <RotateCcw key="i" className="h-4 w-4" />]);
  if (!isSelf) actions.push(profile.role === 'admin' ? ['role_member', <ShieldOff key="i" className="h-4 w-4" />] : ['role_admin', <ShieldCheck key="i" className="h-4 w-4" />]);

  const current = confirm ? meta[confirm] : null;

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
        onConfirm={(note) => (confirm ? decide(confirm, note) : Promise.resolve(false))} />
    </>
  );
}
