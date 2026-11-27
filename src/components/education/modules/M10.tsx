import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose } from '../LessonKit';

type Step = { key: string; ar: string; en: string; q: [string, string]; options: Array<[string, string]> };

const steps: Step[] = [
  {
    key: 'market',
    ar: 'ظروف السوق',
    en: 'Market conditions',
    q: ['في أي ظروف ستتداول؟', 'Which conditions will you trade?'],
    options: [
      ['الأسواق ذات الاتجاه الواضح', 'Clearly trending markets'],
      ['الأسواق العرضية داخل نطاق', 'Ranging markets'],
      ['أتجنب التداول وقت الأخبار الكبرى', 'Avoid trading around major news'],
    ],
  },
  {
    key: 'entry',
    ar: 'شروط الدخول',
    en: 'Entry rules',
    q: ['ما الذي يجب أن يحدث قبل أن تدخل؟', 'What must happen before you enter?'],
    options: [
      ['ارتداد نحو المتوسط المتحرك في اتجاه صاعد', 'Pullback to the moving average in an uptrend'],
      ['إغلاق فوق مقاومة واضحة', 'Close above a clear resistance'],
      ['تفاعل السعر عند منطقة دعم مع تأكيد شمعة', 'Reaction at support confirmed by a candle'],
    ],
  },
  {
    key: 'exit',
    ar: 'شروط الخروج',
    en: 'Exit rules',
    q: ['كيف ستخرج من الصفقة؟', 'How will you exit?'],
    options: [
      ['هدف ثابت بنسبة عائد/مخاطرة 1:2', 'Fixed target at 1:2 reward/risk'],
      ['وقف متحرك يتبع السعر', 'Trailing stop that follows price'],
      ['الخروج عند ظهور إشارة معاكسة', 'Exit on an opposite signal'],
    ],
  },
  {
    key: 'risk',
    ar: 'حدود المخاطرة',
    en: 'Risk limits',
    q: ['كم تخاطر في كل صفقة؟', 'How much do you risk per trade?'],
    options: [
      ['0.5% لكل صفقة، وحد يومي 1.5%', '0.5% per trade, 1.5% daily cap'],
      ['1% لكل صفقة، وحد يومي 3%', '1% per trade, 3% daily cap'],
      ['2% لكل صفقة، وحد أسبوعي 6%', '2% per trade, 6% weekly cap'],
    ],
  },
  {
    key: 'test',
    ar: 'الاختبار',
    en: 'Testing',
    q: ['كيف ستختبر الخطة قبل استخدام أموال حقيقية؟', 'How will you test before using real money?'],
    options: [
      ['اختبار على بيانات تاريخية', 'Backtest on historical data'],
      ['حساب تجريبي لعدة أسابيع', 'Demo account for several weeks'],
      ['الاثنان معاً', 'Both'],
    ],
  },
  {
    key: 'review',
    ar: 'المراجعة',
    en: 'Review',
    q: ['متى ستراجع النتائج؟', 'When will you review results?'],
    options: [
      ['سجل يومي ومراجعة أسبوعية', 'Daily journal, weekly review'],
      ['مراجعة كل 20 صفقة', 'Review every 20 trades'],
      ['مراجعة شهرية شاملة', 'Full monthly review'],
    ],
  },
];

export default function M10() {
  const { t } = useLang();
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState(0);
  const done = steps.filter((s) => picks[s.key] !== undefined).length;
  const step = steps[current];

  const choose = (i: number) => {
    setPicks((p) => ({ ...p, [step.key]: i }));
    if (current < steps.length - 1) window.setTimeout(() => setCurrent((c) => Math.min(c + 1, steps.length - 1)), 220);
  };

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('من الفكرة إلى الخطة', 'From idea to plan')} title={t('الاستراتيجية قواعد مكتوبة قبل الدخول', 'A strategy is rules written before entry')}>
        <Prose>
          <p>
            {t(
              'الاستراتيجية تجيب على أسئلة محددة مسبقاً: متى أتداول؟ متى أدخل وأخرج؟ كم أخاطر؟ كيف أعرف أن الخطة تعمل؟ وجود إجابات مكتوبة يقلل القرارات العاطفية ويجعل النتائج قابلة للقياس والتحسين.',
              'A strategy answers specific questions in advance: when do I trade? When do I enter and exit? How much do I risk? How do I know the plan works? Written answers reduce emotional decisions and make results measurable and improvable.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel>
          <div className="mb-5 flex items-center justify-between">
            <p className="eyebrow">{t('منشئ الاستراتيجية', 'Strategy builder')}</p>
            <span className="font-display text-lg text-silver-300" dir="ltr">
              {done}/{steps.length}
            </span>
          </div>
          <ol className="mb-6 flex gap-1.5">
            {steps.map((s, i) => (
              <li key={s.key} className="flex-1">
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={t(s.ar, s.en)}
                  aria-current={i === current ? 'step' : undefined}
                  className={`h-1.5 w-full rounded-full transition-all duration-300 ${picks[s.key] !== undefined ? 'bg-success-400' : i === current ? 'bg-indigo-400' : 'bg-white/10'}`}
                />
              </li>
            ))}
          </ol>
          <div key={step.key} className="animate-fade-in">
            <p className="text-xs font-semibold text-burgundy-300">
              {t('الخطوة', 'Step')} {current + 1} · {t(step.ar, step.en)}
            </p>
            <h3 className="mt-2 text-lg font-semibold text-snow">{t(step.q[0], step.q[1])}</h3>
            <div className="mt-5 space-y-3">
              {step.options.map((o, i) => {
                const on = picks[step.key] === i;
                return (
                  <button
                    key={o[1]}
                    type="button"
                    onClick={() => choose(i)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-start text-sm transition-all duration-300 ${
                      on ? 'border-success-500/40 bg-success-900/30 text-snow' : 'hairline bg-white/[0.02] text-silver-200 hover:border-indigo-400/40 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? 'border-success-400 bg-success-500 text-ink' : 'border-white/20'}`}>
                      {on && <Check className="h-3 w-3" />}
                    </span>
                    {t(o[0], o[1])}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-6 flex justify-between">
            <button type="button" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)} className="text-xs font-semibold text-silver-400 transition hover:text-snow disabled:opacity-30">
              {t('السابق', 'Back')}
            </button>
            <button type="button" disabled={current === steps.length - 1} onClick={() => setCurrent((c) => c + 1)} className="text-xs font-semibold text-silver-400 transition hover:text-snow disabled:opacity-30">
              {t('التالي', 'Next')}
            </button>
          </div>
        </Panel>

        <div className="gradient-border relative rounded-3xl bg-gradient-to-b from-indigo-900/80 via-ink to-burgundy-950 p-6 shadow-luxe">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-champagne-300">{t('ملخص خطتي', 'My plan')}</p>
            {done > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPicks({});
                  setCurrent(0);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-silver-400 transition hover:text-snow"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('إعادة', 'Reset')}
              </button>
            )}
          </div>
          <dl className="mt-5 space-y-4">
            {steps.map((s) => {
              const pick = picks[s.key];
              return (
                <div key={s.key} className="border-b hairline pb-3 last:border-0">
                  <dt className="text-[11px] text-silver-500">{t(s.ar, s.en)}</dt>
                  <dd className={`mt-1 text-sm ${pick !== undefined ? 'text-snow' : 'text-silver-600'}`}>
                    {pick !== undefined ? t(s.options[pick][0], s.options[pick][1]) : '—'}
                  </dd>
                </div>
              );
            })}
          </dl>
          {done === steps.length && (
            <p className="mt-5 animate-fade-in rounded-2xl border border-success-500/30 bg-success-900/30 px-4 py-3 text-xs leading-6 text-success-300">
              {t('خطتك مكتملة. الخطوة التالية: اختبرها قبل أي مخاطرة حقيقية.', 'Your plan is complete. Next step: test it before any real risk.')}
            </p>
          )}
        </div>
      </div>

      <Callout tone="warning">
        {t(
          'الاستراتيجية الجيدة لا تعني نتائج مضمونة. النتائج السابقة أو الاختبار التاريخي لا تضمن الأداء المستقبلي، وستمر أي خطة بفترات خسارة.',
          'A good strategy does not mean guaranteed results. Past results or backtests do not guarantee future performance, and every plan goes through losing periods.',
        )}
      </Callout>
    </div>
  );
}
