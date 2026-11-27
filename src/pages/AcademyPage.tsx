import { useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, CheckCircle2, Circle, GraduationCap, Lock } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { educationModules, type ModuleMeta } from '@/lib/education';
import { useToast } from '@/components/ui/Toast';
import { Reveal } from '@/components/ui/Reveal';
import { Button, buttonClass } from '@/components/ui/Button';
import { lessonComponents } from '@/components/education/lessons';
import { useEducationProgress, type ProgressMap } from '@/components/education/useEducationProgress';

type ProgressApi = ReturnType<typeof useEducationProgress>;

const pad = (n: number) => String(n).padStart(2, '0');

function ProgressRing({ value, size = 148 }: { value: number; size?: number }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#6090FA" />
            <stop offset="1" stopColor="#7480F5" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(215,212,221,.08)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl text-snow" dir="ltr">
          {Math.round(value)}%
        </span>
      </div>
    </div>
  );
}

function SignInPrompt({ compact = false }: { compact?: boolean }) {
  const { t } = useLang();
  return (
    <div className={`flex items-center gap-3 ${compact ? '' : 'rounded-2xl border hairline bg-white/[0.03] p-4'}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-900/70 text-indigo-300">
        <Lock className="h-4 w-4" />
      </span>
      <div className="text-sm">
        <p className="font-semibold text-snow">{t('سجّل الدخول لحفظ تقدمك', 'Sign in to save your progress')}</p>
        <p className="text-xs text-silver-400">
          {t('المحتوى متاح للجميع، وحفظ التقدم للأعضاء المفعّلين.', 'Content is open to all; progress saving is for active members.')}{' '}
          <Link to="/login" className="font-semibold text-indigo-300 underline-offset-4 hover:text-snow hover:underline">
            {t('تسجيل الدخول', 'Sign in')}
          </Link>
        </p>
      </div>
    </div>
  );
}

function countDone(progress: ProgressMap) {
  return educationModules.filter((m) => progress[m.key]?.completed).length;
}

function Landing({ api }: { api: ProgressApi }) {
  const { t } = useLang();
  const { progress, canSave, loading } = api;
  const done = countDone(progress);
  const pct = (done / educationModules.length) * 100;
  const next = educationModules.find((m) => !progress[m.key]?.completed) ?? educationModules[0];
  const savedCount = educationModules.filter((m) => progress[m.key]?.saved).length;

  return (
    <>
      <section className="relative overflow-hidden pb-16 pt-32 sm:pt-40">
        <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-32 start-1/4 h-[420px] w-[420px] rounded-full bg-burgundy-600/25 blur-[120px]" />
        <div className="pointer-events-none absolute top-20 end-0 h-[360px] w-[360px] rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-end gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="animate-fade-up">
            <p className="eyebrow">
              <GraduationCap className="h-4 w-4" />
              {t('أكاديمية التسامي', 'TASAMI Academy')}
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.15] sm:text-5xl lg:text-6xl">
              <span className="text-gradient">{t('رحلتك لفهم الأسواق تبدأ من هنا', 'Your journey to understanding markets starts here')}</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base font-light leading-8 text-silver-300 sm:text-lg">
              {t(
                'تعلم كيف تعمل الأسواق، وكيف تُقرأ حركة الأسعار، وكيف تُبنى القرارات على المعرفة والتحليل وإدارة المخاطر.',
                'Learn how markets work, how price action is read, and how decisions are built on knowledge, analysis and risk management.',
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={`/academy/${next.key}`} className={buttonClass('primary', 'lg')}>
                {done > 0 ? t('تابع من حيث توقفت', 'Continue where you left off') : t('ابدأ الوحدة الأولى', 'Start module one')}
                <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
              </Link>
              <span className="text-sm text-silver-400">
                {t('12 وحدة تفاعلية · مجانية · تعليمية فقط', '12 interactive modules · free · educational only')}
              </span>
            </div>
          </div>

          <div className="glass-strong gradient-border relative animate-fade-up rounded-3xl p-6 shadow-luxe" style={{ animationDelay: '150ms' }}>
            {canSave ? (
              <div className="flex items-center gap-6">
                <ProgressRing value={loading ? 0 : pct} />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-silver-400">{t('تقدّمك', 'Your progress')}</p>
                  <p className="mt-2 font-display text-3xl text-snow" dir="ltr">
                    {done}/{educationModules.length}
                  </p>
                  <p className="text-sm text-silver-400">{t('وحدات مكتملة', 'modules completed')}</p>
                  {savedCount > 0 && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-champagne-300">
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      {t(`${savedCount} محفوظة`, `${savedCount} saved`)}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <ProgressRing value={0} size={112} />
                <SignInPrompt compact />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">
              <span className="h-px w-8 bg-burgundy-400/60" />
              {t('المسار التعليمي', 'The learning path')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">{t('من الأساسيات إلى الأنظمة الذكية', 'From fundamentals to intelligent systems')}</h2>
          </div>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {educationModules.map((m, i) => (
            <Reveal as="li" key={m.key} delay={(i % 3) * 80}>
              <ModuleCard meta={m} state={progress[m.key]} isNext={canSave && m.key === next.key && done < educationModules.length} />
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  );
}

function ModuleCard({ meta, state, isNext }: { meta: ModuleMeta; state?: { completed: boolean; saved: boolean }; isNext: boolean }) {
  const { t } = useLang();
  return (
    <Link
      to={`/academy/${meta.key}`}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 transition-all duration-500 hover:-translate-y-1 hover:border-burgundy-400/40 hover:shadow-glow-burgundy ${
        isNext ? 'border-indigo-400/40 bg-gradient-to-b from-indigo-900/60 to-ink' : 'hairline bg-white/[0.02]'
      }`}
    >
      <div className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full bg-burgundy-600/0 blur-3xl transition-all duration-700 group-hover:bg-burgundy-600/30" />
      <div className="flex items-start justify-between">
        <span className="font-display text-5xl leading-none text-metal">{pad(meta.index)}</span>
        <div className="flex items-center gap-2">
          {state?.saved && <BookmarkCheck className="h-4 w-4 text-champagne-300" aria-label={t('محفوظ', 'Saved')} />}
          {state?.completed ? (
            <CheckCircle2 className="h-5 w-5 text-success-400" aria-label={t('مكتملة', 'Completed')} />
          ) : (
            <Circle className="h-5 w-5 text-silver-700" />
          )}
        </div>
      </div>
      <h3 className="mt-6 text-lg font-semibold text-snow">{t(meta.title_ar, meta.title_en)}</h3>
      <p className="mt-2 flex-1 text-sm leading-7 text-silver-400">{t(meta.summary_ar, meta.summary_en)}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-burgundy-300 transition-all group-hover:gap-3">
        {isNext ? t('الوحدة التالية', 'Up next') : state?.completed ? t('مراجعة الوحدة', 'Review module') : t('ابدأ الوحدة', 'Start module')}
        <ArrowLeft className="h-3.5 w-3.5 ltr:rotate-180" />
      </span>
    </Link>
  );
}

function LessonView({ meta, api }: { meta: ModuleMeta; api: ProgressApi }) {
  const { t } = useLang();
  const { navigate } = useRouter();
  const toast = useToast();
  const { progress, canSave, setCompleted, setSaved } = api;
  const Lesson = lessonComponents[meta.key];
  const state = progress[meta.key] ?? { completed: false, saved: false };
  const pos = educationModules.findIndex((m) => m.key === meta.key);
  const prev = educationModules[pos - 1];
  const next = educationModules[pos + 1];
  const done = countDone(progress);
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = mobileNavRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [meta.key]);

  const toggleComplete = async () => {
    const ok = await setCompleted(meta.key, !state.completed);
    if (ok && !state.completed) toast(t('أحسنت! تم تسجيل إكمال الوحدة.', 'Well done — module marked complete.'), 'success');
  };

  const toggleSave = async () => {
    const ok = await setSaved(meta.key, !state.saved);
    if (ok) toast(state.saved ? t('أُزيل الدرس من المحفوظات.', 'Lesson removed from saved.') : t('تم حفظ الدرس.', 'Lesson saved.'), 'info');
  };

  const navItem = (m: ModuleMeta, mobile: boolean) => {
    const on = m.key === meta.key;
    const st = progress[m.key];
    return (
      <Link
        key={m.key}
        to={`/academy/${m.key}`}
        aria-current={on ? 'page' : undefined}
        className={
          mobile
            ? `flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${on ? 'border-burgundy-400/50 bg-burgundy-800/60 text-snow' : 'hairline bg-white/[0.02] text-silver-300'}`
            : `group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${on ? 'bg-gradient-to-l from-burgundy-800/60 to-indigo-900/60 text-snow' : 'text-silver-400 hover:bg-white/[0.04] hover:text-snow'}`
        }
      >
        <span className={`font-display ${mobile ? 'text-sm' : 'w-7 text-lg'} ${on ? 'text-burgundy-200' : 'text-silver-500'}`}>{pad(m.index)}</span>
        <span className={mobile ? 'whitespace-nowrap' : 'flex-1 leading-6'}>{t(m.title_ar, m.title_en)}</span>
        {st?.completed && <CheckCircle2 className="h-4 w-4 shrink-0 text-success-400" />}
        {!mobile && st?.saved && <Bookmark className="h-3.5 w-3.5 shrink-0 fill-current text-champagne-300" />}
      </Link>
    );
  };

  return (
    <div className="relative mx-auto max-w-7xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <div className="pointer-events-none absolute -top-20 start-1/3 h-[380px] w-[380px] rounded-full bg-burgundy-700/20 blur-[120px]" />

      <nav ref={mobileNavRef} className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 lg:hidden" aria-label={t('الوحدات', 'Modules')}>
        {educationModules.map((m) => navItem(m, true))}
      </nav>

      <div className="relative grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-5">
            <Link to="/academy" className="inline-flex items-center gap-2 text-xs font-semibold text-silver-400 transition hover:text-snow">
              <ArrowRight className="h-3.5 w-3.5 ltr:rotate-180" />
              {t('فهرس الأكاديمية', 'Academy index')}
            </Link>
            {canSave && (
              <div className="rounded-2xl border hairline bg-white/[0.02] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-silver-400">{t('التقدم', 'Progress')}</span>
                  <span className="font-display text-base text-snow" dir="ltr">
                    {done}/{educationModules.length}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-gradient-to-l from-burgundy-400 to-indigo-400 transition-all duration-700" style={{ width: `${(done / educationModules.length) * 100}%` }} />
                </div>
              </div>
            )}
            <nav className="glass max-h-[calc(100vh-14rem)] space-y-1 overflow-y-auto rounded-3xl p-2" aria-label={t('الوحدات', 'Modules')}>
              {educationModules.map((m) => navItem(m, false))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <header key={`h-${meta.key}`} className="mb-12 animate-fade-up border-b hairline pb-10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow">
                {t('الوحدة', 'Module')} <span className="font-display text-sm tracking-normal" dir="ltr">{pad(meta.index)} / {educationModules.length}</span>
              </span>
              {state.completed && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-900/60 px-3 py-1 text-[11px] font-semibold text-success-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t('مكتملة', 'Completed')}
                </span>
              )}
              {state.saved && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-[11px] font-semibold text-champagne-300">
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {t('محفوظ', 'Saved')}
                </span>
              )}
            </div>
            <div className="mt-5 flex items-start gap-5">
              <span className="hidden font-display text-7xl leading-none text-metal opacity-80 sm:block">{pad(meta.index)}</span>
              <div>
                <h1 className="text-3xl font-semibold leading-tight text-snow sm:text-4xl lg:text-5xl">{t(meta.title_ar, meta.title_en)}</h1>
                <p className="mt-4 max-w-2xl text-base font-light leading-8 text-silver-300">{t(meta.summary_ar, meta.summary_en)}</p>
              </div>
            </div>
          </header>

          <div key={`b-${meta.key}`} className="animate-fade-in">
            {Lesson ? <Lesson /> : null}
          </div>

          <div className="glass-strong sticky bottom-4 z-20 mt-16 flex flex-col gap-4 rounded-3xl p-4 shadow-luxe sm:flex-row sm:items-center sm:justify-between">
            {canSave ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={toggleSave} aria-pressed={state.saved} icon={state.saved ? <BookmarkCheck className="h-4 w-4 text-champagne-300" /> : <Bookmark className="h-4 w-4" />}>
                  {state.saved ? t('محفوظ', 'Saved') : t('حفظ الدرس', 'Save lesson')}
                </Button>
                <Button variant={state.completed ? 'success' : 'primary'} size="sm" onClick={toggleComplete} aria-pressed={state.completed} icon={<CheckCircle2 className="h-4 w-4" />}>
                  {state.completed ? t('مكتملة — إلغاء', 'Completed — undo') : t('تم إكمال الوحدة', 'Mark module complete')}
                </Button>
              </div>
            ) : (
              <SignInPrompt compact />
            )}
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Button variant="ghost" size="sm" disabled={!prev} onClick={() => prev && navigate(`/academy/${prev.key}`)} icon={<ArrowRight className="h-4 w-4 ltr:rotate-180" />}>
                {t('السابق', 'Previous')}
              </Button>
              {next ? (
                <Button variant="secondary" size="sm" onClick={() => navigate(`/academy/${next.key}`)}>
                  {t('التالي', 'Next')}: <span className="max-w-[9rem] truncate">{t(next.title_ar, next.title_en)}</span>
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => navigate('/academy')}>
                  {t('العودة للفهرس', 'Back to index')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AcademyPage({ moduleKey }: { moduleKey?: string }) {
  const api = useEducationProgress();
  const meta = useMemo(() => educationModules.find((m) => m.key === moduleKey), [moduleKey]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink text-snow">
      <Navbar />
      <main>{meta ? <LessonView meta={meta} api={api} /> : <Landing api={api} />}</main>
      <Footer />
    </div>
  );
}
