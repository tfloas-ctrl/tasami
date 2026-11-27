import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { KeyPoints, LessonSection, Panel, Prose, RangeField, Segmented, Stat } from '../LessonKit';

type Mode = 'trading' | 'investing';

const rows = [
  { ar: 'المدة الزمنية', en: 'Time horizon', trading: ['دقائق إلى أسابيع', 'Minutes to weeks'], investing: ['سنوات', 'Years'] },
  { ar: 'عدد الصفقات', en: 'Activity', trading: ['متكررة', 'Frequent'], investing: ['قليلة ومدروسة', 'Few, deliberate'] },
  { ar: 'أساس القرار', en: 'Decision basis', trading: ['حركة السعر والتحليل الفني غالباً', 'Mostly price action and technicals'], investing: ['قيمة الأصل والأساسيات', 'Asset value and fundamentals'] },
  { ar: 'الهدف', en: 'Goal', trading: ['الاستفادة من تقلبات قصيرة', 'Benefit from short-term swings'], investing: ['نمو رأس المال على المدى الطويل', 'Long-term capital growth'] },
  { ar: 'الوقت المطلوب', en: 'Time commitment', trading: ['متابعة مستمرة', 'Ongoing monitoring'], investing: ['مراجعة دورية', 'Periodic review'] },
  { ar: 'المخاطر', en: 'Risk', trading: ['أعلى عادةً، خاصة مع الرافعة', 'Usually higher, especially with leverage'], investing: ['موجودة أيضاً — قد تنخفض القيمة', 'Still present — value can fall'] },
] as const;

export default function M1() {
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>('trading');
  const [exit, setExit] = useState(108);
  const entry = 100;
  const longPnl = exit - entry;
  const shortPnl = entry - exit;
  const fmt = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(0)}`;
  const tone = (v: number) => (v > 0 ? 'text-success-400' : v < 0 ? 'text-danger-400' : 'text-silver-200');

  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('المفهوم', 'The concept')} title={t('التداول ببساطة', 'Trading, simply put')}>
        <Prose>
          <p>
            {t(
              'التداول هو شراء وبيع أدوات مالية — مثل العملات أو الأسهم أو السلع — بهدف الاستفادة من تغيّر أسعارها. المتداول لا يشتري الأصل بالضرورة ليحتفظ به، بل ليستفيد من حركة السعر خلال فترة معينة.',
              'Trading is buying and selling financial instruments — such as currencies, stocks or commodities — with the aim of benefiting from changes in their price. A trader does not necessarily buy an asset to hold it, but to benefit from price movement over a period of time.',
            )}
          </p>
          <p>
            {t(
              'الأسواق تتحرك صعوداً وهبوطاً باستمرار. يمكن للمتداول أن يشتري متوقعاً الصعود، أو يبيع متوقعاً الهبوط. لكن التوقع قد يكون خاطئاً، وعندها تحدث الخسارة.',
              'Markets constantly move up and down. A trader may buy expecting a rise, or sell expecting a fall. But any expectation can be wrong — and that is when losses happen.',
            )}
          </p>
        </Prose>
      </LessonSection>

      <Panel>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t('تجربة تفاعلية', 'Interactive')}</p>
            <h3 className="mt-2 text-lg font-semibold">{t('حرّك سعر الخروج وشاهد النتيجة', 'Move the exit price and see the outcome')}</h3>
          </div>
          <p className="text-xs text-silver-400">{t('سعر الدخول: 100 — لكل وحدة', 'Entry price: 100 — per unit')}</p>
        </div>
        <RangeField label={t('سعر الخروج', 'Exit price')} min={85} max={115} value={exit} onChange={setExit} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border hairline bg-ink/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-success-300">
              <TrendingUp className="h-4 w-4" />
              {t('مركز شراء (توقع الصعود)', 'Buy position (expects a rise)')}
            </div>
            <Stat label={t('الربح / الخسارة', 'Profit / loss')} value={fmt(longPnl)} tone={tone(longPnl)} />
          </div>
          <div className="rounded-2xl border hairline bg-ink/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-danger-300">
              <TrendingDown className="h-4 w-4" />
              {t('مركز بيع (توقع الهبوط)', 'Sell position (expects a fall)')}
            </div>
            <Stat label={t('الربح / الخسارة', 'Profit / loss')} value={fmt(shortPnl)} tone={tone(shortPnl)} />
          </div>
        </div>
        <p className="mt-5 text-xs leading-6 text-silver-400">
          {t(
            'لاحظ أن نفس حركة السعر تعني ربحاً لطرف وخسارة للآخر. لا أحد يعرف مسبقاً إلى أين سيتجه السعر.',
            'Notice that the same price move is a gain for one side and a loss for the other. Nobody knows in advance where price will go.',
          )}
        </p>
      </Panel>

      <LessonSection eyebrow={t('مقارنة', 'Comparison')} title={t('التداول مقابل الاستثمار طويل الأجل', 'Trading vs long-term investing')}>
        <Segmented
          label={t('اختر المقارنة', 'Choose comparison')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'trading', label: t('التداول', 'Trading') },
            { value: 'investing', label: t('الاستثمار', 'Investing') },
          ]}
        />
        <div className="overflow-hidden rounded-3xl border hairline">
          {rows.map((row, i) => (
            <div key={row.en} className={`grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-4 px-5 py-4 text-sm ${i % 2 ? 'bg-white/[0.015]' : 'bg-white/[0.04]'}`}>
              <span className="text-silver-400">{t(row.ar, row.en)}</span>
              <span key={mode} className="animate-fade-in font-semibold text-snow">
                {mode === 'trading' ? t(row.trading[0], row.trading[1]) : t(row.investing[0], row.investing[1])}
              </span>
            </div>
          ))}
        </div>
      </LessonSection>

      <KeyPoints
        items={[
          t('التداول يعتمد على حركة الأسعار في الاتجاهين.', 'Trading relies on price moving in either direction.'),
          t('كل صفقة تحمل احتمال الخسارة مهما بدت واضحة.', 'Every trade carries the possibility of loss, however clear it looks.'),
          t('التداول والاستثمار أسلوبان مختلفان في الوقت والهدف والمخاطر.', 'Trading and investing differ in time, goal and risk.'),
          t('المعرفة وإدارة المخاطر أهم من محاولة توقع كل حركة.', 'Knowledge and risk management matter more than predicting every move.'),
        ]}
      />

    </div>
  );
}
