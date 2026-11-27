import { ArrowLeft, ArrowRight, GraduationCap } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { educationModules } from '@/lib/education';
import { Reveal } from '@/components/ui/Reveal';
import { buttonClass } from '@/components/ui/Button';

export function EducationSection() {
  const { t, lang } = useLang();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const rows = [educationModules.slice(0, 6), educationModules.slice(6, 12)];

  const card = (module: (typeof educationModules)[number]) => (
    <Link
      to={`/academy/${module.key}`}
      className="group relative flex h-full flex-col rounded-2xl border hairline bg-white/[0.02] p-5 transition duration-500 hover:-translate-y-1 hover:border-burgundy-400/40 hover:bg-burgundy-900/20"
    >
      <span className="relative z-10 flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-ink font-display text-xl text-silver-200 transition group-hover:border-burgundy-300/60 group-hover:text-snow">
          {String(module.index).padStart(2, '0')}
        </span>
        <Arrow className="h-4 w-4 text-silver-500 transition group-hover:text-burgundy-200" />
      </span>
      <h3 className="mt-5 text-base font-semibold text-snow">{lang === 'ar' ? module.title_ar : module.title_en}</h3>
      <p className="mt-2 text-sm leading-6 text-silver-400">{lang === 'ar' ? module.summary_ar : module.summary_en}</p>
    </Link>
  );

  return (
    <section id="education" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-700/20 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Reveal>
              <span className="eyebrow">
                <GraduationCap className="h-4 w-4" />
                {t('أكاديمية التسامي', 'TASAMI Academy')}
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-5 text-3xl font-light leading-tight text-snow sm:text-5xl">
                {t('رحلتك لفهم الأسواق ', 'Your journey to understanding ')}
                <span className="text-gradient">{t('تبدأ من هنا', 'the markets starts here')}</span>
              </h2>
            </Reveal>
            <Reveal delay={140}>
              <p className="mt-5 text-base leading-8 text-silver-300">
                {t(
                  'تعلم كيف تعمل الأسواق، وكيف تُقرأ حركة الأسعار، وكيف تُبنى القرارات على المعرفة والتحليل وإدارة المخاطر.',
                  'Learn how markets work, how price action is read, and how decisions are built on knowledge, analysis and risk management.',
                )}
              </p>
            </Reveal>
          </div>
          <Reveal delay={200} className="flex flex-col items-start gap-3 lg:items-end">
            <Link to="/academy" className={buttonClass('primary', 'lg')}>
              {t('ابدأ التعلم', 'Start learning')}
              <Arrow className="h-4 w-4" />
            </Link>
            <p className="text-xs text-silver-500">
              {t('يُحفظ تقدمك تلقائياً للأعضاء المسجلين.', 'Progress is saved automatically for signed-in members.')}
            </p>
          </Reveal>
        </div>

        <div className="mt-14 -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:hidden">
          {educationModules.map((module) => (
            <div key={module.key} className="w-[72%] shrink-0 snap-start sm:w-[44%]">
              {card(module)}
            </div>
          ))}
        </div>

        <div className="mt-16 hidden space-y-10 lg:block">
          {rows.map((row, rowIndex) => (
            <div key={rowIndex} className="relative">
              <span aria-hidden className="absolute inset-x-6 top-[2.6rem] h-px bg-gradient-to-l from-transparent via-burgundy-400/40 to-transparent" />
              <div className="relative grid grid-cols-6 gap-4">
                {row.map((module, index) => (
                  <Reveal key={module.key} delay={index * 70 + rowIndex * 120}>
                    {card(module)}
                  </Reveal>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
