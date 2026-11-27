import { useRef, useState, type PointerEvent } from 'react';
import {
  BellRing,
  BrainCircuit,
  FileBarChart,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  PieChart,
  ReceiptText,
  ShieldCheck,
  UserCog,
  type LucideIcon,
} from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Reveal } from '@/components/ui/Reveal';

type Feature = {
  icon: LucideIcon;
  ar: string;
  en: string;
  lineAr: string;
  lineEn: string;
  points: [string, string][];
};

const features: Feature[] = [
  { icon: UserCog, ar: 'إدارة الحساب', en: 'Account management', lineAr: 'تحكم كامل في بياناتك وحالة حسابك من مكان واحد.', lineEn: 'Full control of your details and account status in one place.', points: [['تحديث البيانات الشخصية', 'Update personal details'], ['متابعة حالة التفعيل', 'Track activation status'], ['إعدادات اللغة والتفضيلات', 'Language and preferences']] },
  { icon: LineChart, ar: 'تحليلات السوق', en: 'Market analytics', lineAr: 'قراءات بصرية واضحة لحركة الأدوات الرئيسية.', lineEn: 'Clear visual readings of key instruments.', points: [['رسوم بيانية تفاعلية', 'Interactive charts'], ['متوسطات ومؤشرات أساسية', 'Core averages and indicators'], ['وصف تعليمي للحركة', 'Educational descriptions of movement']] },
  { icon: BrainCircuit, ar: 'أدوات الذكاء الاصطناعي', en: 'AI tools', lineAr: 'وحدات تحليل ذكية تصف البيانات ولا تعد بالنتائج.', lineEn: 'Intelligent modules that describe data and never promise outcomes.', points: [['رصد الاتجاهات والأنماط', 'Trend and pattern detection'], ['قياس التذبذب', 'Volatility measurement'], ['ملخصات وصفية', 'Descriptive summaries']] },
  { icon: GraduationCap, ar: 'الموارد التعليمية', en: 'Learning resources', lineAr: 'أكاديمية متدرجة من الأساسيات إلى بناء الاستراتيجية.', lineEn: 'A structured academy from basics to strategy building.', points: [['وحدات تعليمية متسلسلة', 'Sequenced modules'], ['إدارة رأس المال والمخاطر', 'Capital and risk management'], ['قاموس مصطلحات', 'Terminology glossary']] },
  { icon: LayoutDashboard, ar: 'لوحة العضو', en: 'Member dashboard', lineAr: 'مساحة خاصة تجمع كل ما يخص عضويتك.', lineEn: 'A private space bringing your membership together.', points: [['نظرة عامة فورية', 'At-a-glance overview'], ['الطلبات وحالاتها', 'Requests and their status'], ['وصول سريع للدعم', 'Quick access to support']] },
  { icon: PieChart, ar: 'نظرة على المحفظة', en: 'Portfolio overview', lineAr: 'عرض منظم لرصيدك وباقتك الحالية.', lineEn: 'An organised view of your balance and current plan.', points: [['الرصيد والباقة', 'Balance and plan'], ['توزيع واضح', 'Clear breakdown'], ['تاريخ التفعيل والانتهاء', 'Activation and expiry dates']] },
  { icon: FileBarChart, ar: 'تقارير الأداء', en: 'Performance reports', lineAr: 'تقارير دورية بأرقام موثقة في حسابك.', lineEn: 'Periodic reports based on figures recorded in your account.', points: [['ملخصات دورية', 'Periodic summaries'], ['مقارنة بين الفترات', 'Period comparisons'], ['تنبيه بأن الأداء السابق لا يضمن المستقبل', 'Reminder that past results do not guarantee future ones']] },
  { icon: ShieldCheck, ar: 'أدوات المخاطر', en: 'Risk tools', lineAr: 'أدوات تساعدك على فهم المخاطرة قبل أي قرار.', lineEn: 'Tools that help you understand risk before any decision.', points: [['حاسبة حجم المركز', 'Position size calculator'], ['نسبة العائد إلى المخاطرة', 'Risk-to-reward ratio'], ['إرشادات وقف الخسارة', 'Stop-loss guidance']] },
  { icon: ReceiptText, ar: 'سجل المعاملات', en: 'Transaction history', lineAr: 'سجل شفاف لكل إيداع وسحب واشتراك.', lineEn: 'A transparent record of every deposit, withdrawal and subscription.', points: [['مراجع فريدة لكل عملية', 'Unique reference per operation'], ['حالات واضحة', 'Clear statuses'], ['تواريخ بتوقيت السعودية', 'Dates in Saudi time']] },
  { icon: BellRing, ar: 'الإشعارات', en: 'Notifications', lineAr: 'تنبيهات فورية عند تحديث حسابك أو طلباتك.', lineEn: 'Timely alerts when your account or requests change.', points: [['تحديثات الطلبات', 'Request updates'], ['تنبيهات الحساب', 'Account alerts'], ['مركز إشعارات موحد', 'Unified notification centre']] },
];

function Glyph({ icon: Icon, size = 'sm', active = false }: { icon: LucideIcon; size?: 'sm' | 'lg'; active?: boolean }) {
  const lg = size === 'lg';
  return (
    <span className={`relative flex shrink-0 items-center justify-center ${lg ? 'h-24 w-24' : 'h-11 w-11'}`} aria-hidden="true">
      <span
        className={`absolute inset-0 rotate-45 rounded-[28%] border transition-all duration-500 ${
          active ? 'border-burgundy-300/60 bg-burgundy-700/30' : 'hairline bg-white/[0.02]'
        }`}
      />
      <span className={`absolute rounded-[26%] border border-indigo-300/20 transition-all duration-500 ${lg ? 'inset-3' : 'inset-1.5'} ${active ? 'bg-indigo-900/60' : ''}`} />
      <Icon className={`relative transition-colors duration-500 ${lg ? 'h-9 w-9' : 'h-[18px] w-[18px]'} ${active ? 'text-snow' : 'text-silver-400'}`} strokeWidth={lg ? 1.25 : 1.6} />
    </span>
  );
}

export function Features() {
  const { t } = useLang();
  const [active, setActive] = useState(0);
  const spotRef = useRef<HTMLDivElement>(null);
  const feature = features[active];

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const node = spotRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--x', `${event.clientX - rect.left}px`);
    node.style.setProperty('--y', `${event.clientY - rect.top}px`);
  };

  return (
    <section id="features" aria-labelledby="features-title" className="relative isolate overflow-hidden bg-ink py-24 sm:py-32">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute start-1/3 top-1/4 h-[30rem] w-[30rem] rounded-full bg-burgundy-900/50 blur-[150px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-burgundy-400/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">
              <span className="h-px w-10 bg-burgundy-300/60" aria-hidden="true" />
              {t('مزايا المنصة', 'Platform features')}
            </p>
            <h2 id="features-title" className="mt-6 text-4xl font-semibold leading-tight sm:text-5xl">
              <span className="text-metal">{t('كل ما تحتاجه،', 'Everything you need,')}</span>{' '}
              <span className="text-gradient">{t('في منظومة واحدة.', 'in one ecosystem.')}</span>
            </h2>
          </Reveal>
          <Reveal delay={120} className="max-w-md">
            <p className="text-base font-light leading-loose text-silver-400">
              {t(
                'عشر أدوات مترابطة صُممت لتمنحك وضوحاً في إدارة حسابك، وفهماً أعمق للأسواق، ووعياً أكبر بالمخاطر.',
                'Ten connected tools designed to give you clarity over your account, a deeper understanding of markets and greater risk awareness.',
              )}
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-6 lg:mt-20 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div
              ref={spotRef}
              onPointerMove={onPointer}
              id="feature-spotlight"
              className="group relative h-full overflow-hidden rounded-[2rem] p-px [--x:50%] [--y:30%]"
              style={{ background: 'radial-gradient(420px circle at var(--x) var(--y), rgba(96,144,250,.55), rgba(79,91,230,.25) 40%, rgba(215,212,221,.08) 70%)' }}
            >
              <div className="relative flex h-full min-h-[360px] flex-col sm:min-h-[420px] overflow-hidden rounded-[calc(2rem-1px)] bg-gradient-to-br from-[#0C0F26] via-ink to-burgundy-950 p-8 sm:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{ background: 'radial-gradient(360px circle at var(--x) var(--y), rgba(116,128,245,.12), transparent 60%)' }}
                />
                <div aria-hidden="true" className="grid-bg absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
                <span aria-hidden="true" className="absolute -bottom-10 end-6 select-none font-display text-[10rem] leading-none text-white/[0.03] sm:text-[14rem]">
                  {String(active + 1).padStart(2, '0')}
                </span>

                <div key={active} className="relative flex flex-1 flex-col animate-fade-in">
                  <div className="flex items-start justify-between gap-6">
                    <Glyph icon={feature.icon} size="lg" active />
                    <span className="font-display text-sm tracking-[0.3em] text-silver-500">
                      {String(active + 1).padStart(2, '0')} / {features.length}
                    </span>
                  </div>
                  <h3 className="mt-10 text-3xl font-semibold text-snow sm:text-4xl">{t(feature.ar, feature.en)}</h3>
                  <p className="mt-4 max-w-md text-base font-light leading-relaxed text-silver-300">{t(feature.lineAr, feature.lineEn)}</p>
                  <ul className="mt-auto grid gap-3 pt-10 sm:grid-cols-3">
                    {feature.points.map(([ar, en], i) => (
                      <li
                        key={en}
                        className="animate-fade-up rounded-2xl border hairline bg-white/[0.03] px-4 py-3 text-sm text-silver-200"
                        style={{ animationDelay: `${120 + i * 90}ms` }}
                      >
                        <span className="mb-2 block h-px w-6 bg-gradient-to-r from-burgundy-300 to-indigo-300" aria-hidden="true" />
                        {t(ar, en)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-5">
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1" aria-label={t('قائمة المزايا', 'Feature list')}>
              {features.map((f, i) => {
                const on = i === active;
                return (
                  <li key={f.en}>
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => setActive(i)}
                      aria-pressed={on}
                      aria-controls="feature-spotlight"
                      className={`group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border px-4 py-3 text-start transition-all duration-300 ${
                        on ? 'border-burgundy-400/30 bg-gradient-to-l from-burgundy-900/50 to-indigo-900/40 rtl:bg-gradient-to-r' : 'border-transparent hover:bg-white/[0.03]'
                      }`}
                    >
                      <Glyph icon={f.icon} active={on} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm font-semibold transition-colors ${on ? 'text-snow' : 'text-silver-300 group-hover:text-snow'}`}>{t(f.ar, f.en)}</span>
                        <span className="mt-0.5 block truncate text-xs text-silver-500">{t(f.lineAr, f.lineEn)}</span>
                      </span>
                      <span className={`font-display text-xs tabular-nums transition-colors ${on ? 'text-burgundy-300' : 'text-silver-600'}`}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-3 start-0 w-px bg-gradient-to-b from-burgundy-300 to-indigo-400 transition-transform duration-500 ${on ? 'scale-y-100' : 'scale-y-0'}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
