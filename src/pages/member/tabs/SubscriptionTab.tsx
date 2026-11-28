import { useRef, useState } from 'react';
import { CalendarClock, Check, Crown, Hourglass } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { notifyOwner } from '@/lib/notifyOwner';
import { friendlyError } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/format';
import type { Plan, SubscriptionRequest } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, StatusBadge } from '@/components/ui/Status';
import { useToast } from '@/components/ui/Toast';
import { CheckoutModal } from '@/components/home/CheckoutModal';
import { Panel, PanelHeader } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';
import { subscriptionRef } from '@/pages/member/labels';

export default function SubscriptionTab() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { profile } = useAuth();
  const { me, plans, derived, subscriptions, refreshAfterAction } = useMemberData();
  const [requesting, setRequesting] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);
  const busy = useRef(false);

  const plan = derived.currentPlan;
  const start = me.subscription_started_at ? new Date(me.subscription_started_at).getTime() : null;
  const end = me.subscription_expires_at ? new Date(me.subscription_expires_at).getTime() : null;
  const daysLeft = end ? Math.max(0, Math.ceil((end - Date.now()) / 86400000)) : null;
  const totalDays = start && end ? Math.max(1, Math.round((end - start) / 86400000)) : plan?.duration_days ?? null;
  const progress = daysLeft !== null && totalDays ? Math.min(100, Math.max(0, (daysLeft / totalDays) * 100)) : 0;
  const activePlans = plans.filter((p) => p.is_active);
  const pending = derived.pendingSubscription;
  const planName = (id: string) => {
    const p = plans.find((x) => x.id === id);
    return p ? t(p.name_ar, p.name_en) : t('باقة', 'Plan');
  };

  const request = async (target: Plan) => {
    if (busy.current) return;
    if (target.price !== null && target.price !== undefined && target.price > 0) {
      setCheckoutPlan(target);
      return;
    }
    busy.current = true;
    setRequesting(target.id);
    try {
      const { data, error } = await supabase.rpc('request_subscription', { p_plan_id: target.id, p_payment_method: 'usdt', p_payment_reference: 'unpriced-plan', p_receipt_path: null });
      if (error) throw error;
      const row = data as SubscriptionRequest;
      void notifyOwner('subscription', row.id);
      toast(t('تم إرسال طلب الاشتراك للمراجعة.', 'Subscription request sent for review.'), 'success');
      await refreshAfterAction();
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      busy.current = false;
      setRequesting(null);
    }
  };

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-burgundy-600/20 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow"><Crown className="h-3.5 w-3.5" />{t('باقتك الحالية', 'Your current plan')}</p>
            <h2 className="mt-3 text-2xl font-semibold text-snow">{plan ? t(plan.name_ar, plan.name_en) : me.active_package || t('لا توجد باقة فعّالة', 'No active plan')}</h2>
            <div className="mt-3"><StatusBadge status={me.subscription_status} /></div>
            {plan && <p className="mt-4 max-w-md text-sm leading-7 text-silver-400">{t(plan.description_ar, plan.description_en)}</p>}
          </div>
          <div className="space-y-3 rounded-2xl border hairline bg-ink/40 p-4">
            <div className="flex justify-between text-sm"><span className="text-silver-400">{t('تاريخ البدء', 'Start date')}</span><span className="text-snow">{formatDate(me.subscription_started_at, lang)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-silver-400">{t('تاريخ الانتهاء', 'Expiry date')}</span><span className="text-snow">{formatDate(me.subscription_expires_at, lang)}</span></div>
            {daysLeft !== null && (
              <div className="pt-2">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-silver-400"><CalendarClock className="h-3.5 w-3.5" />{t('الأيام المتبقية', 'Days remaining')}</span>
                  <span className="font-semibold tabular-nums text-snow">{daysLeft}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className={`h-full rounded-full transition-all duration-700 ${daysLeft <= 5 ? 'bg-warning-400' : 'bg-gradient-to-l from-burgundy-400 to-indigo-400'}`} style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </Panel>

      {pending && (
        <div className="flex items-center gap-3 rounded-2xl border border-warning-500/25 bg-warning-900/25 p-4 text-sm text-warning-300">
          <Hourglass className="h-5 w-5 shrink-0" />
          <p>{t(`طلب الاشتراك في «${planName(pending.plan_id)}» قيد المراجعة منذ ${formatDate(pending.created_at, lang)}.`, `Your request for “${planName(pending.plan_id)}” has been under review since ${formatDate(pending.created_at, lang)}.`)}</p>
        </div>
      )}

      <div>
        <PanelHeader title={t('التجديد والترقية', 'Renew or upgrade')} eyebrow={t('الباقات المتاحة', 'AVAILABLE PLANS')} />
        {activePlans.length === 0 ? (
          <EmptyState icon={<Crown className="h-6 w-6" />} title={t('لا توجد باقات متاحة حالياً', 'No plans available right now')} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activePlans.map((p) => {
              const current = p.id === me.plan_id;
              const features = (lang === 'ar' ? p.features_ar : p.features_en) ?? [];
              return (
                <div key={p.id} className={`relative flex flex-col rounded-3xl p-5 ${p.is_featured ? 'glass-strong gradient-border shadow-glow' : 'glass'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-snow">{t(p.name_ar, p.name_en)}</h3>
                    {current && <span className="rounded-full bg-indigo-700/60 px-2.5 py-1 text-[10px] font-semibold text-indigo-100">{t('الحالية', 'Current')}</span>}
                  </div>
                  <p className="mt-3 text-2xl font-semibold tabular-nums text-snow">
                    {p.price !== null ? formatMoney(p.price, lang, p.currency || 'SAR') : t('حسب الطلب', 'On request')}
                    <span className="ms-2 text-xs font-normal text-silver-500">{t(`/ ${p.duration_days} يوماً`, `/ ${p.duration_days} days`)}</span>
                  </p>
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-silver-300">
                    {features.slice(0, 5).map((f) => <li key={f} className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-burgundy-300" />{f}</li>)}
                  </ul>
                  <Button className="mt-5 w-full" variant={p.is_featured ? 'primary' : 'secondary'} size="sm" disabled={!!pending || (requesting !== null && requesting !== p.id)}
                    loading={requesting === p.id} onClick={() => void request(p)}>
                    {current ? t('طلب التجديد', 'Request renewal') : t('طلب الاشتراك', 'Request plan')}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Panel>
        <PanelHeader title={t('سجل طلبات الاشتراك', 'Subscription request history')} />
        {subscriptions.length === 0 ? (
          <p className="py-6 text-center text-sm text-silver-500">{t('لم تقدّم أي طلب اشتراك بعد.', 'You have not submitted any subscription requests yet.')}</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {subscriptions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-snow">{planName(s.plan_id)}</p>
                  <p className="font-mono text-[11px] text-silver-500" dir="ltr">{subscriptionRef(s.id)}</p>
                  {s.admin_note && <p className="mt-1 text-xs text-silver-400">{s.admin_note}</p>}
                </div>
                {s.charged_amount !== null && <span className="text-xs tabular-nums text-silver-300">{formatMoney(Number(s.charged_amount), lang)}</span>}
                <span className="text-[11px] text-silver-500">{formatDate(s.created_at, lang)}</span>
                <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <CheckoutModal
        plan={checkoutPlan}
        userId={profile?.id ?? null}
        onClose={() => {
          setCheckoutPlan(null);
          void refreshAfterAction();
        }}
      />
    </div>
  );
}
