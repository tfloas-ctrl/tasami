import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Compass, Cpu, Target } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { Reveal } from '@/components/ui/Reveal';

function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight;
      const start = viewport * 0.75;
      const total = rect.height;
      const passed = start - rect.top;
      setProgress(Math.max(0, Math.min(1, total > 0 ? passed / total : 0)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  return { ref, progress };
}

export function Story() {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const { ref: timelineRef, progress } = useScrollProgress<HTMLOListElement>();

  const missionCustom = lang === 'ar' ? settings.about?.mission_ar : settings.about?.mission_en;
  const mission =
    missionCustom?.trim() ||
    t(
      'نؤمن أن فهم الأسواق يبدأ بالمعرفة قبل القرار. نبني في التسامي منظومة تجمع التعليم المالي الرصين، والتحليل المنهجي، والأدوات التقنية الحديثة، لنساعد أعضاءنا على قراءة الأسواق بوعي وإدارة المخاطر بانضباط.',
      'We believe understanding the markets begins with knowledge before any decision. At TASAMI we are building an ecosystem that unites rigorous financial education, methodical analysis and modern technology, helping members read markets with awareness and manage risk with discipline.',
    );

  const pillars = [
    {
      icon: Target,
      title: t('الرسالة', 'Mission'),
      body: mission,
    },
    {
      icon: BookOpenCheck,
      title: t('المنهج التعليمي', 'Educational approach'),
      body: t(
        'مسار متدرج يبدأ من الأساسيات وينتهي ببناء استراتيجية، يضع إدارة المخاطر في قلب كل درس، ويشرح حدود كل أداة بصدق.',
        'A progressive path from the fundamentals to building a strategy, with risk management at the heart of every lesson and an honest account of each tool’s limits.',
      ),
    },
    {
      icon: Cpu,
      title: t('التقنية', 'Technology'),
      body: t(
        'أدوات تحليل وأنظمة ذكية تساعد على تنظيم المعلومة وقراءة البيانات — مع إدراك أنها أدوات مساعدة، لا تخطئ أحياناً فحسب، بل قد تخسر.',
        'Analytical tools and intelligent systems that help organise information and read data — understood as aids that can be wrong and can lose money.',
      ),
    },
    {
      icon: Compass,
      title: t('الرؤية', 'Vision'),
      body: t(
        'أن نكون مرجعاً خليجياً موثوقاً لمن يريد فهم الأسواق بعمق، بتجربة راقية تحترم وقت العضو وعقله.',
        'To become a trusted Gulf reference for those who want a deep understanding of markets, through a refined experience that respects members’ time and judgement.',
      ),
    },
  ];

  const timeline = (settings.timeline ?? []).filter(
    (item) => settings.founding_verified || String(item.year) !== String(settings.founding_year),
  );

  return (
    <section id="about" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute -top-40 start-[-10%] h-[520px] w-[520px] rounded-full bg-burgundy-700/25 blur-[140px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 end-[-10%] h-[420px] w-[420px] rounded-full bg-indigo-700/20 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Reveal>
                <h2 className="text-4xl font-light leading-[1.15] text-snow sm:text-5xl lg:text-[3.4rem]">
                  <span className="block">{t('رؤية مختلفة.', 'A different vision.')}</span>
                  <span className="block text-metal">{t('منهج متطور.', 'An evolved approach.')}</span>
                  <span className="block text-gradient">{t('نحو آفاق جديدة.', 'Toward new horizons.')}</span>
                </h2>
              </Reveal>

              {settings.founding_verified && settings.founding_year && (
                <Reveal delay={160} className="mt-12 flex items-end gap-5">
                  <span className="font-display text-7xl font-light leading-none text-metal sm:text-8xl">{settings.founding_year}</span>
                  <span className="mb-2 border-s hairline ps-4 text-sm text-silver-300">
                    {t(`تأسست عام ${settings.founding_year}`, `Founded in ${settings.founding_year}`)}
                  </span>
                </Reveal>
              )}

              <Reveal delay={220}>
                <p className="mt-10 max-w-md text-base leading-8 text-silver-300">
                  {t(
                    'المعرفة أولاً، ثم التحليل، ثم القرار. هذا هو الترتيب الذي نبني عليه كل ما نقدمه.',
                    'Knowledge first, then analysis, then the decision. That is the order behind everything we offer.',
                  )}
                </p>
              </Reveal>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ol className="divide-y divide-white/[0.07] border-y hairline">
              {pillars.map((pillar, index) => {
                const Icon = pillar.icon;
                return (
                  <Reveal as="li" key={pillar.title} delay={index * 90} className="group grid grid-cols-[auto_1fr] gap-6 py-10 sm:gap-10 sm:py-12">
                    <span className="font-display text-5xl font-light leading-none text-silver-600 transition-colors duration-500 group-hover:text-burgundy-300 sm:text-6xl">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border hairline bg-indigo-900/40 text-indigo-300 transition duration-500 group-hover:border-burgundy-400/40 group-hover:text-burgundy-200">
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="text-xl font-semibold text-snow sm:text-2xl">{pillar.title}</h3>
                      </div>
                      <p className="mt-4 max-w-xl text-base leading-8 text-silver-300">{pillar.body}</p>
                    </div>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </div>

        {timeline.length > 0 && (
          <div className="mt-28">
            <Reveal className="mb-14 text-center">
              <span className="eyebrow">{t('محطات المسيرة', 'Milestones')}</span>
            </Reveal>
            <ol ref={timelineRef} className="relative mx-auto max-w-4xl">
              <span aria-hidden className="absolute inset-y-0 start-5 w-px bg-white/10 md:start-1/2" />
              <span
                aria-hidden
                className="absolute start-5 top-0 w-px origin-top bg-gradient-to-b from-burgundy-400 via-burgundy-500 to-indigo-400 md:start-1/2"
                style={{ height: `${progress * 100}%` }}
              />
              {timeline.map((item, index) => {
                const even = index % 2 === 0;
                return (
                  <li key={`${item.year}-${index}`} className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-14 last:pb-0 md:grid-cols-2 md:gap-16">
                    <span
                      aria-hidden
                      className="absolute start-5 top-2 h-3 w-3 -translate-x-1/2 rounded-full border border-burgundy-300 bg-ink shadow-glow-burgundy rtl:translate-x-1/2 md:start-1/2"
                    />
                    <span className="md:hidden" />
                    <Reveal
                      delay={80}
                      className={`${even ? 'md:col-start-1 md:text-end' : 'md:col-start-2'}`}
                    >
                      <span className="font-display text-4xl font-light text-metal">{item.year}</span>
                      <h4 className="mt-2 text-lg font-semibold text-snow">{lang === 'ar' ? item.title_ar : item.title_en}</h4>
                      <p className="mt-2 text-sm leading-7 text-silver-400">{lang === 'ar' ? item.body_ar : item.body_en}</p>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
