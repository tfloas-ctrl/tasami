import { useState } from 'react';
import { BarChart3, Bitcoin, Building2, Coins, Gem } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose } from '../LessonKit';

type Market = {
  key: string;
  icon: LucideIcon;
  ar: string;
  en: string;
  desc: [string, string];
  examples: string[];
  traits: Array<[string, string]>;
  risk: number;
};

const markets: Market[] = [
  {
    key: 'fx',
    icon: Coins,
    ar: 'العملات (الفوركس)',
    en: 'Forex',
    desc: [
      'تداول عملة مقابل أخرى على شكل أزواج. يُعد أكبر سوق مالي في العالم من حيث حجم التداول اليومي، ويعمل على مدار 24 ساعة خلال أيام الأسبوع.',
      'Trading one currency against another in pairs. It is the largest financial market by daily volume and runs 24 hours on weekdays.',
    ],
    examples: ['EUR/USD', 'GBP/USD', 'USD/JPY'],
    traits: [
      ['سيولة عالية جداً في الأزواج الرئيسية', 'Very high liquidity in major pairs'],
      ['يتأثر بأسعار الفائدة والبيانات الاقتصادية', 'Driven by interest rates and economic data'],
      ['يُتداول غالباً بالرافعة المالية، ما يضاعف المخاطر', 'Often traded with leverage, which magnifies risk'],
    ],
    risk: 4,
  },
  {
    key: 'stocks',
    icon: Building2,
    ar: 'الأسهم',
    en: 'Stocks',
    desc: [
      'حصص ملكية في شركات مدرجة. يتأثر سعر السهم بأداء الشركة ونتائجها المالية وتوقعات السوق والمزاج العام.',
      'Ownership shares in listed companies. A stock price reflects company performance, earnings, market expectations and overall sentiment.',
    ],
    examples: ['Aramco 2222', 'Al Rajhi 1120', 'Apple AAPL'],
    traits: [
      ['تعمل خلال ساعات السوق المحلي', 'Trade during local exchange hours'],
      ['تتأثر بإعلانات الأرباح وأخبار الشركة', 'Move on earnings and company news'],
      ['قد تحدث فجوات سعرية بين الإغلاق والافتتاح', 'Can gap between close and next open'],
    ],
    risk: 3,
  },
  {
    key: 'indices',
    icon: BarChart3,
    ar: 'المؤشرات',
    en: 'Indices',
    desc: [
      'مقياس لأداء مجموعة من الأسهم معاً. تداول المؤشر يعني التعرض لحركة سلة كاملة بدلاً من شركة واحدة.',
      'A measure of how a group of stocks performs together. Trading an index means exposure to a whole basket instead of one company.',
    ],
    examples: ['TASI', 'S&P 500', 'NASDAQ 100'],
    traits: [
      ['تنويع ضمني داخل المؤشر', 'Built-in diversification within the index'],
      ['تعكس المزاج الاقتصادي العام', 'Reflect broad economic sentiment'],
      ['قد تتحرك بقوة في الأحداث الكبرى', 'Can move sharply on major events'],
    ],
    risk: 3,
  },
  {
    key: 'commodities',
    icon: Gem,
    ar: 'السلع',
    en: 'Commodities',
    desc: [
      'مواد خام مثل الذهب والنفط والفضة. تتأثر أسعارها بالعرض والطلب العالمي والأحداث الجيوسياسية والمخزونات.',
      'Raw materials such as gold, oil and silver. Prices respond to global supply and demand, geopolitics and inventories.',
    ],
    examples: ['XAU/USD', 'Brent', 'WTI'],
    traits: [
      ['الذهب يُنظر إليه أحياناً كملاذ في الأزمات', 'Gold is sometimes seen as a haven in crises'],
      ['النفط حساس لقرارات الإنتاج والأخبار', 'Oil is sensitive to output decisions and news'],
      ['تقلبات قد تكون حادة', 'Volatility can be sharp'],
    ],
    risk: 4,
  },
  {
    key: 'crypto',
    icon: Bitcoin,
    ar: 'العملات الرقمية',
    en: 'Crypto',
    desc: [
      'أصول رقمية تعمل على تقنية البلوك تشين. تتداول على مدار الساعة طوال الأسبوع، وتشتهر بتقلبات كبيرة جداً.',
      'Digital assets built on blockchain technology. They trade around the clock, every day, and are known for very large swings.',
    ],
    examples: ['BTC', 'ETH', 'SOL'],
    traits: [
      ['تداول 24/7 بلا إغلاق', '24/7 trading with no close'],
      ['تقلبات عالية جداً وتحركات مفاجئة', 'Very high volatility and sudden moves'],
      ['تنظيم يختلف من دولة لأخرى', 'Regulation varies by country'],
    ],
    risk: 5,
  },
];

function RiskMeter({ level }: { level: number }) {
  const { t } = useLang();
  const labels = [t('منخفض', 'Low'), t('متوسط-منخفض', 'Low-mid'), t('متوسط', 'Medium'), t('مرتفع', 'High'), t('مرتفع جداً', 'Very high')];
  const colors = ['bg-success-400', 'bg-success-400', 'bg-warning-400', 'bg-danger-400', 'bg-danger-500'];
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-silver-300">{t('مستوى التقلب والمخاطرة', 'Volatility & risk level')}</span>
        <span className="font-semibold text-snow">{labels[level - 1]}</span>
      </div>
      <div className="flex gap-1.5" role="meter" aria-valuemin={1} aria-valuemax={5} aria-valuenow={level}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`h-2 flex-1 rounded-full transition-all duration-500 ${n <= level ? colors[level - 1] : 'bg-white/10'}`} />
        ))}
      </div>
    </div>
  );
}

export default function M3() {
  const { t } = useLang();
  const [active, setActive] = useState(markets[0].key);
  const market = markets.find((m) => m.key === active) ?? markets[0];

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('خريطة الأسواق', 'Market map')} title={t('خمسة أسواق، خصائص مختلفة', 'Five markets, different characters')}>
        <Prose>
          <p>
            {t(
              'لكل سوق طبيعته: ساعات عمله، وما يحرّك أسعاره، ومدى تقلبه. فهم هذه الفروق يساعدك على اختيار ما يناسب وقتك وتحمّلك للمخاطر. اختر سوقاً لاستكشافه.',
              'Each market has its own nature: trading hours, what drives prices, and how volatile it is. Understanding these differences helps you choose what fits your time and risk tolerance. Pick a market to explore.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5" role="tablist" aria-label={t('أنواع الأسواق', 'Market types')}>
        {markets.map((m) => {
          const on = m.key === active;
          return (
            <button
              key={m.key}
              role="tab"
              aria-selected={on}
              onClick={() => setActive(m.key)}
              className={`group flex flex-col items-start gap-3 rounded-2xl border p-4 text-start transition-all duration-300 ${
                on ? 'border-burgundy-400/60 bg-gradient-to-b from-burgundy-900/70 to-indigo-900/50 shadow-glow-burgundy' : 'hairline bg-white/[0.02] hover:border-indigo-400/40 hover:bg-white/[0.04]'
              }`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${on ? 'bg-burgundy-500/30 text-burgundy-100' : 'bg-indigo-900/60 text-indigo-300'}`}>
                <m.icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-snow">{t(m.ar, m.en)}</span>
            </button>
          );
        })}
      </div>

      <Panel key={market.key} className="animate-fade-in">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <h3 className="text-2xl font-semibold text-snow">{t(market.ar, market.en)}</h3>
            <p className="text-[15px] font-light leading-8 text-silver-200">{t(market.desc[0], market.desc[1])}</p>
            <div>
              <p className="label">{t('أمثلة', 'Examples')}</p>
              <div className="flex flex-wrap gap-2">
                {market.examples.map((ex) => (
                  <span key={ex} dir="ltr" className="rounded-full border hairline bg-ink/60 px-3 py-1 font-display text-sm text-silver-100">
                    {ex}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-6">
            <RiskMeter level={market.risk} />
            <ul className="space-y-3">
              {market.traits.map(([ar, en]) => (
                <li key={en} className="flex gap-3 text-sm leading-7 text-silver-200">
                  <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-400" />
                  {t(ar, en)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Panel>

      <Callout tone="warning">
        {t(
          'مستوى المخاطرة هنا تقريبي وتعليمي. المخاطرة الفعلية تعتمد أيضاً على حجم الصفقة والرافعة المالية وظروف السوق، وقد تحدث خسائر في أي سوق.',
          'The risk level shown is approximate and educational. Actual risk also depends on position size, leverage and market conditions — losses can occur in any market.',
        )}
      </Callout>
    </div>
  );
}
