import { useEffect, useState } from 'react';
import { Activity, Cpu, Database, ListChecks, Send } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose, RangeField, usePrefersReducedMotion } from '../LessonKit';

const stages = [
  { icon: Database, ar: 'البيانات', en: 'Data', body: ['جمع الأسعار والأحجام والأخبار وتنظيفها. أخطاء البيانات تنتقل إلى كل ما بعدها.', 'Collect and clean prices, volumes and news. Data errors flow into everything downstream.'] },
  { icon: Cpu, ar: 'النموذج', en: 'Model', body: ['خوارزمية تبحث عن أنماط أو علاقات إحصائية في البيانات التاريخية.', 'An algorithm looks for patterns or statistical relationships in historical data.'] },
  { icon: ListChecks, ar: 'القواعد', en: 'Rules', body: ['تحويل مخرجات النموذج إلى قرارات واضحة مع حدود للمخاطرة وحجم الصفقة.', 'Turn model output into clear decisions with risk and size limits.'] },
  { icon: Send, ar: 'التنفيذ', en: 'Execution', body: ['إرسال الأوامر تلقائياً. التأخير والانزلاق وانقطاع الاتصال واردة.', 'Send orders automatically. Latency, slippage and outages can happen.'] },
  { icon: Activity, ar: 'المراقبة', en: 'Monitoring', body: ['متابعة الأداء والأعطال باستمرار، مع إيقاف النظام عند السلوك غير المتوقع.', 'Continuously watch performance and faults, and halt on unexpected behavior.'] },
];

function Pipeline() {
  const { t } = useLang();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) return undefined;
    const id = window.setInterval(() => setActive((a) => (a + 1) % stages.length), 2200);
    return () => window.clearInterval(id);
  }, [reduced, paused]);

  const s = stages[active];
  return (
    <Panel>
      <p className="eyebrow">{t('خط المعالجة', 'The pipeline')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('من البيانات إلى التنفيذ', 'From data to execution')}</h3>
      <div className="mt-8 grid grid-cols-5 gap-2 sm:gap-4">
        {stages.map((st, i) => {
          const on = i === active;
          const past = i < active;
          return (
            <div key={st.en} className="relative flex flex-col items-center">
              {i < stages.length - 1 && (
                <div className="absolute top-6 h-px w-full overflow-hidden bg-white/10 ltr:left-1/2 rtl:right-1/2 sm:top-7">
                  <div className={`h-full bg-gradient-to-r from-burgundy-400 to-indigo-400 transition-all duration-700 ${past ? 'w-full' : 'w-0'}`} />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setActive(i);
                  setPaused(true);
                }}
                aria-pressed={on}
                aria-label={t(st.ar, st.en)}
                className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-500 sm:h-14 sm:w-14 ${
                  on ? 'border-burgundy-400/60 bg-gradient-to-br from-burgundy-600 to-indigo-600 text-snow shadow-glow-burgundy' : past ? 'border-indigo-400/40 bg-indigo-900/70 text-indigo-200' : 'hairline bg-ink text-silver-400'
                }`}
              >
                {on && !reduced && !paused && <span className="absolute inset-0 animate-pulse-ring rounded-2xl border border-burgundy-300/50" />}
                <st.icon className="h-5 w-5" />
              </button>
              <span className={`mt-3 text-center text-[11px] font-semibold sm:text-xs ${on ? 'text-snow' : 'text-silver-400'}`}>{t(st.ar, st.en)}</span>
            </div>
          );
        })}
      </div>
      <div key={active} className="mt-6 animate-fade-in rounded-2xl border hairline bg-ink/50 px-5 py-4">
        <p className="font-semibold text-snow">{t(s.ar, s.en)}</p>
        <p className="mt-1 text-sm leading-7 text-silver-300">{t(s.body[0], s.body[1])}</p>
      </div>
      {paused && !reduced && (
        <button type="button" onClick={() => setPaused(false)} className="mt-3 text-xs font-semibold text-indigo-300 hover:text-snow">
          {t('استئناف العرض التلقائي', 'Resume auto-play')}
        </button>
      )}
    </Panel>
  );
}

function Overfitting() {
  const { t } = useLang();
  const [complexity, setComplexity] = useState(3);
  const levels = Array.from({ length: 10 }, (_, i) => i + 1);
  const train = (c: number) => 80 * Math.exp(-c / 3) + 4;
  const test = (c: number) => 80 * Math.exp(-c / 3) + 4 + 0.9 * (c - 1) ** 1.6;
  const max = Math.max(...levels.map(test));
  const gap = test(complexity) - train(complexity);
  return (
    <Panel>
      <p className="eyebrow">{t('الإفراط في المواءمة', 'Overfitting')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('نموذج ممتاز على الماضي، ضعيف في الواقع', 'Great on the past, weak in reality')}</h3>
      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-4">
          <RangeField label={t('تعقيد النموذج', 'Model complexity')} value={complexity} min={1} max={10} onChange={setComplexity} />
          <p className="text-sm leading-7 text-silver-300">
            {gap > 20
              ? t('الخطأ على البيانات الجديدة يتزايد: النموذج حفظ ضجيج الماضي بدلاً من التعلم منه.', 'Error on new data is rising: the model memorized past noise instead of learning.')
              : t('توازن أفضل بين البيانات التاريخية والبيانات الجديدة.', 'A better balance between historical and unseen data.')}
          </p>
          <div className="flex gap-4 text-[11px] text-silver-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-400" />
              {t('خطأ التدريب', 'Training error')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-burgundy-400" />
              {t('خطأ البيانات الجديدة', 'Unseen-data error')}
            </span>
          </div>
        </div>
        <div dir="ltr" className="flex h-44 items-end gap-2 rounded-2xl border hairline bg-ink/60 p-4">
          {levels.map((c) => (
            <button key={c} type="button" onClick={() => setComplexity(c)} aria-label={`${c}`} className={`flex h-full flex-1 items-end gap-0.5 transition-opacity ${c === complexity ? 'opacity-100' : 'opacity-40 hover:opacity-70'}`}>
              <span className="w-1/2 rounded-t bg-indigo-400 transition-all duration-500" style={{ height: `${(train(c) / max) * 100}%` }} />
              <span className="w-1/2 rounded-t bg-burgundy-400 transition-all duration-500" style={{ height: `${(test(c) / max) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}

export default function M11() {
  const { t } = useLang();
  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('الأنظمة الذكية', 'Intelligent systems')} title={t('ماذا يفعل التداول الآلي فعلاً؟', 'What does automated trading actually do?')}>
        <Prose>
          <p>
            {t(
              'التداول الخوارزمي يعني تنفيذ قواعد محددة بواسطة برنامج بدلاً من الإنسان. أما التداول المدعوم بالذكاء الاصطناعي فيستخدم نماذج تتعلم من البيانات لتحليل كميات كبيرة منها، والتعرف على أنماط قد يصعب رصدها يدوياً، وأتمتة التنفيذ والمراقبة.',
              'Algorithmic trading means a program executes defined rules instead of a human. AI-assisted trading uses models that learn from data to analyze large volumes of it, recognize patterns that are hard to spot manually, and automate execution and monitoring.',
            )}
          </p>
          <p>
            {t(
              'الميزة الأساسية هي السرعة والاتساق وإزالة جزء من العاطفة. لكن النظام لا يفهم العالم؛ هو يعمم مما رآه في الماضي، وقد يفشل عندما تتغير ظروف السوق.',
              'The main benefits are speed, consistency and removing some emotion. But a system does not understand the world; it generalizes from what it saw in the past and can fail when market conditions change.',
            )}
          </p>
        </Prose>
      </LessonSection>
      <Pipeline />
      <Overfitting />
      <div className="rounded-3xl border border-danger-500/35 bg-gradient-to-b from-danger-900/50 to-ink p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-danger-300">{t('حدود ومخاطر', 'Limits & risks')}</p>
        <h3 className="mt-2 text-xl font-semibold text-snow">{t('لا يوجد نظام يضمن الربح', 'No system guarantees profit')}</h3>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            [t('لا ربح مضمون', 'No guaranteed profit'), t('حتى أكثر الأنظمة تطوراً تمر بفترات خسارة، وقد تخسر رأس المال.', 'Even the most advanced systems have losing periods and can lose capital.')],
            [t('الأعطال واردة', 'Malfunctions happen'), t('أخطاء برمجية أو انقطاع اتصال أو بيانات خاطئة قد تسبب خسائر سريعة.', 'Bugs, outages or bad data can cause rapid losses.')],
            [t('الإفراط في المواءمة', 'Overfitting'), t('نتائج ممتازة على الماضي لا تعني أداءً مماثلاً في المستقبل.', 'Excellent backtests do not imply similar future performance.')],
            [t('تغيّر ظروف السوق', 'Regime change'), t('الأنماط التي تعلمها النموذج قد تختفي فجأة مع الأحداث الكبرى.', 'Patterns a model learned can vanish suddenly with major events.')],
          ].map(([a, b]) => (
            <li key={a} className="rounded-2xl border border-danger-500/20 bg-ink/40 p-4">
              <p className="font-semibold text-danger-300">{a}</p>
              <p className="mt-1 text-sm leading-7 text-silver-300">{b}</p>
            </li>
          ))}
        </ul>
      </div>
      <Callout tone="info">
        {t(
          'الذكاء الاصطناعي أداة تساعد في التحليل واتخاذ القرار، وليس بديلاً عن إدارة المخاطر أو الإشراف البشري. تعامل مع أي ادعاء بأرباح مضمونة بحذر شديد.',
          'AI is a tool that supports analysis and decisions — not a substitute for risk management or human oversight. Treat any claim of guaranteed profits with great caution.',
        )}
      </Callout>
    </div>
  );
}
