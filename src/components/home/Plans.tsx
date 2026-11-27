import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Check, Clock, Crown, ShieldCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notifyOwner } from '@/lib/notifyOwner';
import { formatMoney, formatNumber } from '@/lib/format';
import type { Plan } from '@/lib/types';
import { Reveal } from '@/components/ui/Reveal';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/Status';
import { useToast } from '@/components/ui/Toast';

function PlanCard({
  plan,
  isCurrent,
  isPending,
  onSelect,
}: {
  plan: Plan;
  isCurrent: boolean;
  isPending: boolean;
  onSelect: (plan: Plan) => void;
}) {
  const { t, lang } = useLang();
  const features = (lang === 'ar' ? plan.features_ar : plan.features_en) ?? [];
  const limits = lang === 'ar' ? plan.limits_ar : plan.limits_en;
  const tier = plan.slug ? plan.slug.toUpperCase() : plan.name_en.toUpperCase();

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
  };

  const days = plan.duration_days;
  const durationText = t(`${formatNumber(days, lang, 0)} يوماً`, `${formatNumber(days, lang, 0)} days`);

  return (
    <div
      onMouseMove={onMove}
      className={`group relative flex h-full flex-col overflow-hidden rounded-[28px] p-7 transition duration-500 sm:p-8 ${
        plan.is_featured
          ? 'glass-strong gradient-border shadow-glow-burgundy lg:-translate-y-4'
          : 'glass hover:-translate-y-1 hover:border-white/20'
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: 'radial-gradient(380px circle at var(--mx, 50%) var(--my, 0%), rgba(59,110,240,0.22), transparent 60%)' }}
      />
      {plan.slug === 'aitrade' && (
        <div aria-hidden className="relative -mx-7 -mt-7 mb-6 aspect-[16/10] overflow-hidden sm:-mx-8 sm:-mt-8">
          <img
            src="/images/backgrounds/IMG_3246.jpeg"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-[50%_8%] transition-transform duration-[1200ms] ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-950 via-indigo-950/30 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(79,91,230,.25),transparent_70%)] mix-blend-screen" />
          <span className="glass absolute bottom-3 start-3 rounded-full px-3 py-1 text-[10px] font-semibold tracking-wide text-silver-200">
            {t('صورة توضيحية للواجهة', 'Illustrative interface')}
          </span>
        </div>
      )}
      {plan.is_featured && (
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full bg-burgundy-500/30 blur-[80px]" />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div>
          {lang === 'ar' && <p className="font-display text-sm tracking-[0.35em] text-silver-400">{tier}</p>}
          <h3 className="mt-1 text-2xl font-semibold text-snow">{lang === 'ar' ? plan.name_ar : plan.name_en}</h3>
        </div>
        {plan.is_featured && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-burgundy-300/30 bg-burgundy-800/60 px-3 py-1 text-[11px] font-semibold text-burgundy-100">
            <Crown className="h-3.5 w-3.5" />
            {t('الباقة المميزة', 'Featured')}
          </span>
        )}
      </div>

      <p className="relative mt-4 min-h-[3rem] text-sm leading-7 text-silver-300">{lang === 'ar' ? plan.description_ar : plan.description_en}</p>

      <div className="relative mt-6 border-y hairline py-6">
        {plan.price === null || plan.price === undefined ? (
          <p className="text-lg font-semibold text-silver-200">{t('السعر يُحدد قريباً', 'Pricing to be announced')}</p>
        ) : (
          <p className="font-display text-5xl font-light text-metal">{formatMoney(plan.price, lang, plan.currency || 'SAR')}</p>
        )}
        <p className="mt-2 inline-flex items-center gap-2 text-xs text-silver-400">
          <Clock className="h-3.5 w-3.5" />
          {t('المدة:', 'Duration:')} {durationText}
        </p>
      </div>

      <ul className="relative mt-6 flex-1 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-silver-200">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-800/70 text-indigo-200">
              <Check className="h-3 w-3" />
            </span>
            {feature}
          </li>
        ))}
      </ul>

      {limits && <p className="relative mt-6 rounded-xl border hairline bg-ink/40 px-4 py-3 text-xs leading-6 text-silver-400">{limits}</p>}

      <div className="relative mt-7">
        {isCurrent ? (
          <span className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-success-500/30 bg-success-900/40 text-sm font-semibold text-success-300">
            <ShieldCheck className="h-4 w-4" />
            {t('باقتك الحالية', 'Your current plan')}
          </span>
        ) : isPending ? (
          <span className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-warning-500/30 bg-warning-900/40 text-sm font-semibold text-warning-300">
            <Clock className="h-4 w-4" />
            {t('طلبك قيد المراجعة', 'Your request is under review')}
          </span>
        ) : (
          <Button variant={plan.is_featured ? 'primary' : 'secondary'} className="w-full" onClick={() => onSelect(plan)}>
            {t('اختر الباقة', 'Choose plan')}
          </Button>
        )}
      </div>
    </div>
  );
}

export function Plans() {
  const { t, lang } = useLang();
  const { navigate } = useRouter();
  const { session, profile } = useAuth();
  const toast = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<Plan | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const { data, error } = await supabase.from('plans').select('*').eq('is_active', true).order('sort_order');
    if (error) {
      friendlyError(error);
      setFailed(true);
    } else {
      setPlans((data as Plan[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const userId = profile?.id ?? null;
  const loadPending = useCallback(async () => {
    if (!userId) {
      setPendingPlanId(null);
      return;
    }
    const { data, error } = await supabase
      .from('subscription_requests')
      .select('plan_id')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error('pending subscription lookup failed', error);
      return;
    }
    setPendingPlanId((data as { plan_id: string } | null)?.plan_id ?? null);
  }, [userId]);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  const onSelect = (plan: Plan) => {
    if (!session) return navigate('/register');
    if (!profile || profile.account_status !== 'active') return navigate('/account-status');
    setConfirming(plan);
  };

  const submit = async () => {
    if (!confirming) return;
    setSubmitting(true);
    const { data, error } = await supabase.rpc('request_subscription', { p_plan_id: confirming.id });
    setSubmitting(false);
    if (error) {
      const message = friendlyError(error);
      toast(t(message.ar, message.en), 'error');
      return;
    }
    toast(t('تم إرسال طلب الاشتراك. سيتم التفعيل بعد مراجعة الإدارة.', 'Subscription request sent. It will be activated after admin review.'), 'success');
    setPendingPlanId(confirming.id);
    setConfirming(null);
    const id = (data as { id?: string } | null)?.id ?? (typeof data === 'string' ? data : null);
    if (id) void notifyOwner('subscription', id);
  };

  const hasPending = pendingPlanId !== null;

  return (
    <section id="plans" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-20 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-burgundy-800/25 blur-[160px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 start-0 h-[380px] w-[380px] rounded-full bg-indigo-700/20 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Reveal>
            <span className="eyebrow">{t('الباقات', 'Plans')}</span>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="mt-5 text-3xl font-light text-snow sm:text-5xl">
              {t('اختر المسار ', 'Choose the path ')}
              <span className="text-gradient">{t('الذي يناسبك', 'that suits you')}</span>
            </h2>
          </Reveal>
          <Reveal delay={140}>
            <p className="mt-5 text-sm leading-7 text-silver-400">
              {t('يتم تفعيل الاشتراك بعد مراجعة الإدارة.', 'Subscriptions are activated after admin review.')}
            </p>
          </Reveal>
        </div>

        <div className="mt-16">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((key) => (
                <div key={key} className="glass h-[520px] animate-pulse rounded-[28px]" />
              ))}
            </div>
          ) : failed ? (
            <div className="mx-auto max-w-lg">
              <ErrorState message={t('تعذر تحميل الباقات الآن.', 'Could not load plans right now.')} onRetry={() => void load()} />
            </div>
          ) : plans.length === 0 ? (
            <EmptyState
              title={t('لا توجد باقات متاحة حالياً', 'No plans available right now')}
              body={t('سيتم الإعلان عن الباقات قريباً.', 'Plans will be announced soon.')}
            />
          ) : (
            <div className={`grid items-stretch gap-6 md:grid-cols-2 ${plans.length >= 4 ? 'xl:grid-cols-4' : plans.length === 3 ? 'lg:grid-cols-3' : ''}`}>
              {plans.map((plan, index) => (
                <Reveal key={plan.id} delay={index * 100} className="h-full">
                  <PlanCard
                    plan={plan}
                    isCurrent={profile?.plan_id === plan.id && profile.subscription_status === 'active'}
                    isPending={pendingPlanId === plan.id || (profile?.plan_id === plan.id && profile.subscription_status === 'pending')}
                    onSelect={onSelect}
                  />
                </Reveal>
              ))}
            </div>
          )}
        </div>

        <p className="mx-auto mt-12 max-w-2xl text-center text-xs leading-6 text-silver-500">
          {t(
            'الاشتراك يمنح الوصول إلى الخدمات والمحتوى الموضح في كل باقة، ولا يتضمن أي ضمان لتحقيق أرباح. التداول ينطوي على مخاطر عالية.',
            'A subscription grants access to the services and content described in each plan and does not include any guarantee of profit. Trading involves high risk.',
          )}
        </p>
      </div>

      <Modal open={confirming !== null} onClose={() => !submitting && setConfirming(null)} title={t('تأكيد طلب الاشتراك', 'Confirm subscription request')}>
        {confirming && (
          <div className="space-y-5">
            <div className="rounded-2xl border hairline bg-ink/40 p-5">
              <p className="text-lg font-semibold text-snow">{lang === 'ar' ? confirming.name_ar : confirming.name_en}</p>
              <p className="mt-1 text-sm text-silver-400">
                {confirming.price === null
                  ? t('السعر يُحدد قريباً', 'Pricing to be announced')
                  : formatMoney(confirming.price, lang, confirming.currency || 'SAR')}
                {' · '}
                {t(`${formatNumber(confirming.duration_days, lang, 0)} يوماً`, `${formatNumber(confirming.duration_days, lang, 0)} days`)}
              </p>
            </div>
            <p className="text-sm leading-7 text-silver-300">
              {t(
                'سيُرسل طلبك إلى الإدارة للمراجعة. يتم تفعيل الاشتراك بعد مراجعة الإدارة، وستصلك إشعارات بحالة الطلب.',
                'Your request will be sent to the administration for review. The subscription is activated after admin review and you will be notified of its status.',
              )}
            </p>
            {hasPending && (
              <p className="rounded-xl border border-warning-500/25 bg-warning-900/40 px-4 py-3 text-xs text-warning-300">
                {t('لديك طلب اشتراك قيد المراجعة بالفعل.', 'You already have a subscription request under review.')}
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setConfirming(null)} disabled={submitting}>
                {t('إلغاء', 'Cancel')}
              </Button>
              <Button onClick={() => void submit()} loading={submitting}>
                {t('تأكيد الطلب', 'Confirm request')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
