import { Cable, Cpu, Database, LineChart } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Reveal } from '@/components/ui/Reveal';
import { IntelligenceCore } from '@/components/home/intelligence/IntelligenceCore';
import { AnalysisPanel } from '@/components/home/intelligence/AnalysisPanel';

export function Intelligence() {
  const { t, lang } = useLang();

  const flow = [
    { icon: Database, ar: 'قراءة البيانات', en: 'Read the data', bodyAr: 'تجميع السلاسل السعرية وتنظيفها وتوحيدها.', bodyEn: 'Collect, clean and normalise price series.' },
    { icon: Cpu, ar: 'المعالجة الذكية', en: 'Intelligent processing', bodyAr: 'حساب المتوسطات والتذبذب والتراجعات والأنماط.', bodyEn: 'Compute averages, volatility, drawdowns and patterns.' },
    { icon: LineChart, ar: 'قراءة واضحة', en: 'Clear reading', bodyAr: 'عرض بصري ووصفي يساعد على الفهم، لا على التنبؤ.', bodyEn: 'Visual, descriptive output that aids understanding — not prediction.' },
  ];

  return (
    <section id="ai" aria-labelledby="ai-title" className="relative isolate overflow-hidden bg-ink py-24 sm:py-32">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute end-[-10%] top-0 h-[40rem] w-[40rem] rounded-full bg-indigo-800/25 blur-[160px]" />
        <div className="absolute bottom-0 start-[-15%] h-[36rem] w-[36rem] rounded-full bg-burgundy-800/30 blur-[160px]" />
        <div className="grid-bg absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Reveal>
              <p className="eyebrow">
                <span className="h-px w-10 bg-burgundy-300/60" aria-hidden="true" />
                <span className="font-display text-sm normal-case tracking-[0.3em]">TMF Intelligence</span>
              </p>
            </Reveal>
            <Reveal delay={100}>
              <h2 id="ai-title" className={`mt-6 text-4xl font-semibold leading-[1.25] sm:text-5xl lg:text-6xl ${lang === 'en' ? 'font-display' : ''}`}>
                <span className="text-metal">{t('الذكاء الذي يرى', 'Intelligence that sees')}</span>{' '}
                <span className="text-gradient">{t('ما وراء الأرقام.', 'beyond the numbers.')}</span>
              </h2>
            </Reveal>
            <Reveal delay={200}>
              <p className="mt-6 max-w-xl text-base font-light leading-loose text-silver-300 sm:text-lg">
                {t(
                  'تقنيات تحليل متقدمة تساعد على قراءة بيانات السوق، ودراسة الاتجاهات، وفهم السيناريوهات المحتملة.',
                  'Advanced analytical techniques that help read market data, study trends and understand possible scenarios.',
                )}
              </p>
            </Reveal>
            <Reveal delay={300}>
              <ol className="mt-10 space-y-0">
                {flow.map(({ icon: Icon, ar, en, bodyAr, bodyEn }, i) => (
                  <li key={en} className="group relative flex gap-5 pb-7 last:pb-0">
                    {i < flow.length - 1 && <span aria-hidden="true" className="absolute start-5 top-11 h-[calc(100%-2.75rem)] w-px bg-gradient-to-b from-indigo-400/40 to-transparent" />}
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border hairline bg-indigo-900/50 transition group-hover:border-indigo-400/50 group-hover:shadow-glow">
                      <Icon className="h-[18px] w-[18px] text-indigo-200" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="flex items-baseline gap-3 text-sm font-semibold text-snow">
                        <span className="font-display text-xs text-burgundy-300">0{i + 1}</span>
                        {t(ar, en)}
                      </p>
                      <p className="mt-1 text-sm text-silver-400">{t(bodyAr, bodyEn)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
          <Reveal delay={150} className="lg:col-span-6">
            <IntelligenceCore />
          </Reveal>
        </div>

        <div className="mt-16 grid gap-6 lg:mt-24 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <AnalysisPanel />
          </Reveal>
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Reveal delay={200}>
              <div className="glass relative overflow-hidden rounded-3xl p-6">
                <div aria-hidden="true" className="absolute -end-10 -top-10 h-32 w-32 rounded-full bg-indigo-500/20 blur-3xl" />
                <Cable className="h-5 w-5 text-indigo-300" aria-hidden="true" />
                <p className="mt-4 text-sm font-semibold text-snow">{t('مصمم للتكامل المستقبلي', 'Built for future integration')}</p>
                <p className="mt-2 text-sm leading-relaxed text-silver-400">
                  {t(
                    'صُممت هذه الوحدة لتتكامل مستقبلاً مع مصادر بيانات سوق حقيقية ونماذج ذكاء اصطناعي، مع إبقاء الطابع التعليمي والوصفي للمخرجات.',
                    'This module is designed to integrate with real market data sources and AI models in the future, while keeping its output educational and descriptive.',
                  )}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
