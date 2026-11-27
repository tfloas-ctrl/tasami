import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/Status';
import { LessonSection, Prose } from '../LessonKit';

type Term = { en: string; ar: string; def_ar: string; def_en: string };

const terms: Term[] = [
  { en: 'Pip', ar: 'النقطة (بيب)', def_ar: 'أصغر وحدة تغيّر قياسية في سعر زوج العملات، وغالباً تساوي 0.0001.', def_en: 'The smallest standard price increment in a currency pair, usually 0.0001.' },
  { en: 'Spread', ar: 'الفارق (السبريد)', def_ar: 'الفرق بين سعر الشراء وسعر البيع. يمثل تكلفة ضمنية لكل صفقة.', def_en: 'The difference between the buy (ask) and sell (bid) price — an implicit cost on every trade.' },
  { en: 'Lot', ar: 'اللوت', def_ar: 'وحدة قياس حجم الصفقة. اللوت القياسي في العملات يساوي 100,000 وحدة من العملة الأساسية.', def_en: 'A unit of trade size. A standard forex lot equals 100,000 units of the base currency.' },
  { en: 'Leverage', ar: 'الرافعة المالية', def_ar: 'استخدام أموال مقترضة للتحكم بمركز أكبر من رأس المال. تضخّم الأرباح والخسائر معاً.', def_en: 'Using borrowed funds to control a position larger than your capital. It magnifies both gains and losses.' },
  { en: 'Margin', ar: 'الهامش', def_ar: 'المبلغ المحجوز من حسابك لفتح مركز برافعة والحفاظ عليه.', def_en: 'The amount set aside from your account to open and maintain a leveraged position.' },
  { en: 'Stop Loss', ar: 'وقف الخسارة', def_ar: 'أمر يغلق الصفقة تلقائياً عند سعر محدد للحد من الخسارة. قد يُنفَّذ بسعر أسوأ في الأسواق السريعة.', def_en: 'An order that closes a trade automatically at a set price to limit loss. It may fill worse in fast markets.' },
  { en: 'Take Profit', ar: 'جني الأرباح', def_ar: 'أمر يغلق الصفقة تلقائياً عند بلوغ السعر هدفاً محدداً.', def_en: 'An order that closes a trade automatically when price reaches a set target.' },
  { en: 'Drawdown', ar: 'التراجع', def_ar: 'نسبة الانخفاض في قيمة الحساب من أعلى قمة إلى أدنى قاع لاحق.', def_en: 'The percentage decline in account value from a peak to a subsequent trough.' },
  { en: 'Liquidity', ar: 'السيولة', def_ar: 'سهولة الشراء أو البيع دون تحريك السعر كثيراً.', def_en: 'How easily an asset can be bought or sold without moving its price much.' },
  { en: 'Volatility', ar: 'التقلب', def_ar: 'مقدار وسرعة تغيّر السعر خلال فترة. التقلب العالي يعني فرصاً ومخاطر أكبر.', def_en: 'How much and how fast price changes over a period. High volatility means bigger opportunity and bigger risk.' },
  { en: 'Bullish', ar: 'صاعد', def_ar: 'توقع أو ميل نحو ارتفاع الأسعار.', def_en: 'An expectation of, or bias toward, rising prices.' },
  { en: 'Bearish', ar: 'هابط', def_ar: 'توقع أو ميل نحو انخفاض الأسعار.', def_en: 'An expectation of, or bias toward, falling prices.' },
  { en: 'Slippage', ar: 'الانزلاق السعري', def_ar: 'الفرق بين السعر المطلوب والسعر الفعلي للتنفيذ، ويحدث غالباً وقت التقلب العالي.', def_en: 'The gap between the requested price and the actual fill price, common during high volatility.' },
  { en: 'Candlestick', ar: 'الشمعة اليابانية', def_ar: 'تمثيل بصري للافتتاح والإغلاق والقمة والقاع خلال فترة زمنية.', def_en: 'A visual of the open, close, high and low over a time period.' },
  { en: 'Trend', ar: 'الاتجاه', def_ar: 'الوجهة العامة لحركة السعر: صاعد أو هابط أو عرضي.', def_en: 'The general direction of price: up, down or sideways.' },
  { en: 'Risk/Reward', ar: 'العائد إلى المخاطرة', def_ar: 'مقارنة الخسارة المحتملة بالربح المحتمل في صفقة، مثل 1:2.', def_en: 'Comparing a trade’s potential loss to its potential gain, such as 1:2.' },
  { en: 'Support', ar: 'الدعم', def_ar: 'منطقة سعرية قد يظهر عندها اهتمام شرائي يوقف الهبوط — دون ضمان.', def_en: 'A price area where buying interest may halt a decline — never guaranteed.' },
  { en: 'Resistance', ar: 'المقاومة', def_ar: 'منطقة سعرية قد يظهر عندها ضغط بيعي يوقف الصعود — دون ضمان.', def_en: 'A price area where selling pressure may halt a rise — never guaranteed.' },
  { en: 'Position Size', ar: 'حجم المركز', def_ar: 'مقدار الأصل في الصفقة، ويُحسب عادة من نسبة المخاطرة ومسافة وقف الخسارة.', def_en: 'How much of an asset a trade holds, usually derived from risk percentage and stop distance.' },
  { en: 'Backtesting', ar: 'الاختبار التاريخي', def_ar: 'تطبيق استراتيجية على بيانات سابقة لتقييمها. لا يضمن نتائج مستقبلية.', def_en: 'Applying a strategy to past data to evaluate it. It does not guarantee future results.' },
];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

const firstLetter = (term: Term, lang: 'ar' | 'en') => {
  if (lang === 'en') return term.en[0].toUpperCase();
  const word = term.ar.replace(/^ال/, '');
  return normalize(word)[0];
};

export default function M12() {
  const { t, lang } = useLang();
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string | null>(null);

  const letters = useMemo(() => Array.from(new Set(terms.map((x) => firstLetter(x, lang)))).sort((a, b) => a.localeCompare(b, lang)), [lang]);

  const results = useMemo(() => {
    const q = normalize(query);
    return terms
      .filter((x) => !letter || firstLetter(x, lang) === letter)
      .filter((x) => !q || [x.en, x.ar, x.def_ar, x.def_en].some((f) => normalize(f).includes(q)))
      .sort((a, b) => (lang === 'en' ? a.en.localeCompare(b.en) : a.ar.replace(/^ال/, '').localeCompare(b.ar.replace(/^ال/, ''), 'ar')));
  }, [query, letter, lang]);

  return (
    <div className="space-y-10">
      <LessonSection eyebrow={t('مرجع سريع', 'Quick reference')} title={t('لغة السوق بين يديك', 'The language of markets, at hand')}>
        <Prose>
          <p>{t('ابحث بالعربية أو الإنجليزية. يمكنك أيضاً التصفية حسب الحرف الأول.', 'Search in Arabic or English. You can also filter by first letter.')}</p>
        </Prose>
      </LessonSection>

      <div className="glass-strong sticky top-24 z-10 space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('ابحث عن مصطلح… مثال: الرافعة أو Spread', 'Search a term… e.g. Leverage or الرافعة')}
            aria-label={t('بحث في القاموس', 'Search glossary')}
            className="field ps-11 pe-11"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label={t('مسح', 'Clear')} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-silver-400 hover:text-snow">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setLetter(null)}
            aria-pressed={letter === null}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${letter === null ? 'bg-burgundy-700 text-snow' : 'text-silver-400 hover:bg-white/5 hover:text-snow'}`}
          >
            {t('الكل', 'All')}
          </button>
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLetter(letter === l ? null : l)}
              aria-pressed={letter === l}
              className={`h-7 w-7 shrink-0 rounded-full text-xs font-semibold transition ${letter === l ? 'bg-burgundy-700 text-snow' : 'text-silver-400 hover:bg-white/5 hover:text-snow'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-silver-500" aria-live="polite">
        {t(`${results.length} مصطلح`, `${results.length} terms`)}
      </p>

      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title={t('لا توجد نتائج مطابقة', 'No matching terms')}
          body={t('جرّب كلمة أخرى أو امسح عوامل التصفية.', 'Try another word or clear the filters.')}
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setLetter(null);
              }}
              className="text-sm font-semibold text-indigo-300 underline underline-offset-4 hover:text-snow"
            >
              {t('مسح البحث', 'Clear search')}
            </button>
          }
        />
      ) : (
        <dl className="grid gap-4 md:grid-cols-2">
          {results.map((x) => (
            <div key={x.en} className="group rounded-3xl border hairline bg-white/[0.02] p-5 transition-all duration-300 hover:border-burgundy-400/40 hover:bg-white/[0.04]">
              <dt className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-lg font-semibold text-snow">{lang === 'ar' ? x.ar : x.en}</span>
                <span className={`text-burgundy-300 ${lang === 'ar' ? 'font-display text-base' : 'text-sm'}`} dir={lang === 'ar' ? 'ltr' : 'rtl'}>
                  {lang === 'ar' ? x.en : x.ar}
                </span>
              </dt>
              <dd className="mt-3 text-sm leading-7 text-silver-200">{lang === 'ar' ? x.def_ar : x.def_en}</dd>
              <dd className="mt-2 border-t hairline pt-2 text-xs leading-6 text-silver-500" dir={lang === 'ar' ? 'ltr' : 'rtl'}>
                {lang === 'ar' ? x.def_en : x.def_ar}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
