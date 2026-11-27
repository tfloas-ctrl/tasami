import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { Callout, KeyPoints, LessonSection, Panel, Prose, RangeField, Stat } from '../LessonKit';

const money = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 0 });

function PositionCalculator() {
  const { t } = useLang();
  const [capital, setCapital] = useState(10000);
  const [riskPct, setRiskPct] = useState(1);
  const [stopPct, setStopPct] = useState(2);
  const [rr, setRr] = useState(2);

  const riskAmount = (capital * riskPct) / 100;
  const position = stopPct > 0 ? riskAmount / (stopPct / 100) : 0;
  const exposure = capital > 0 ? position / capital : 0;
  const reward = riskAmount * rr;
  const breakeven = (1 / (1 + rr)) * 100;

  return (
    <Panel>
      <p className="eyebrow">{t('حاسبة حجم الصفقة', 'Position size calculator')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('حدّد خسارتك المقبولة أولاً', 'Decide your acceptable loss first')}</h3>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <label className="block">
            <span className="label">{t('رأس المال (دولار)', 'Capital (USD)')}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              dir="ltr"
              className="field font-display text-lg"
              value={capital}
              onChange={(e) => setCapital(Math.max(0, Math.min(100000000, Number(e.target.value) || 0)))}
            />
          </label>
          <RangeField label={t('نسبة المخاطرة لكل صفقة', 'Risk per trade')} value={riskPct} min={0.25} max={5} step={0.25} onChange={setRiskPct} display={`${riskPct}%`} />
          <RangeField label={t('مسافة وقف الخسارة', 'Stop-loss distance')} value={stopPct} min={0.25} max={10} step={0.25} onChange={setStopPct} display={`${stopPct}%`} />
          <RangeField label={t('نسبة العائد إلى المخاطرة', 'Reward-to-risk ratio')} value={rr} min={0.5} max={4} step={0.5} onChange={setRr} display={`1 : ${rr}`} accent="accent-success-400" />
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t('المبلغ المعرّض للخسارة', 'Amount at risk')} value={`$${money(riskAmount)}`} tone="text-danger-300" />
            <Stat label={t('حجم المركز', 'Position size')} value={`$${money(position)}`} hint={t(`${(exposure * 100).toFixed(0)}% من رأس المال`, `${(exposure * 100).toFixed(0)}% of capital`)} />
            <Stat label={t('الهدف المحتمل', 'Potential target')} value={`$${money(reward)}`} tone="text-success-300" />
            <Stat label={t('نسبة النجاح للتعادل', 'Break-even win rate')} value={`${breakeven.toFixed(0)}%`} />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-silver-300">{t('المخاطرة مقابل العائد', 'Risk vs reward')}</p>
            <div dir="ltr" className="flex h-10 overflow-hidden rounded-xl text-[11px] font-semibold">
              <div className="flex items-center justify-center bg-danger-500/70 text-ink transition-all duration-500" style={{ width: `${100 / (1 + rr)}%` }}>
                1R
              </div>
              <div className="flex flex-1 items-center justify-center bg-success-500/70 text-ink transition-all duration-500">{rr}R</div>
            </div>
          </div>
          {exposure > 1 && (
            <Callout tone="warning">
              {t(
                `هذا الحجم يتطلب رافعة تقارب ${exposure.toFixed(1)}x. الرافعة تضخّم الخسائر كما تضخّم الأرباح.`,
                `This size needs roughly ${exposure.toFixed(1)}x leverage. Leverage magnifies losses as much as gains.`,
              )}
            </Callout>
          )}
          <p className="text-xs leading-6 text-silver-400">
            {t(
              'الهدف المحتمل ليس مضموناً، وقد يُنفَّذ وقف الخسارة بسعر أسوأ في الأسواق السريعة (انزلاق سعري).',
              'The potential target is not guaranteed, and a stop may fill at a worse price in fast markets (slippage).',
            )}
          </p>
        </div>
      </div>
    </Panel>
  );
}

function DrawdownTable() {
  const { t } = useLang();
  const [loss, setLoss] = useState(30);
  const need = (l: number) => (l / (100 - l)) * 100;
  const rows = [5, 10, 20, 30, 40, 50, 60, 75, 90];
  const top = Math.max(100, need(loss));
  return (
    <Panel>
      <p className="eyebrow">{t('رياضيات الخسارة', 'The math of loss')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('كم تحتاج لتعويض التراجع؟', 'How much do you need to recover?')}</h3>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <RangeField label={t('نسبة التراجع', 'Drawdown')} value={loss} min={1} max={90} onChange={setLoss} display={`-${loss}%`} accent="accent-danger-400" />
          <div className="space-y-3" dir="ltr">
            <div className="h-3 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-danger-500/80 transition-all duration-500" style={{ width: `${(loss / top) * 100}%` }} />
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-success-500/80 transition-all duration-500" style={{ width: `${(need(loss) / top) * 100}%` }} />
            </div>
          </div>
          <p className="text-sm leading-7 text-silver-200">
            {t(
              `بعد خسارة ${loss}% تحتاج إلى ربح ${need(loss).toFixed(0)}% فقط للعودة إلى نقطة البداية.`,
              `After a ${loss}% loss you need a ${need(loss).toFixed(0)}% gain just to get back to where you started.`,
            )}
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border hairline text-sm">
          <div className="grid grid-cols-2 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-silver-300">
            <span>{t('الخسارة', 'Loss')}</span>
            <span>{t('الربح المطلوب للتعافي', 'Gain to recover')}</span>
          </div>
          {rows.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setLoss(r)}
              className={`grid w-full grid-cols-2 px-4 py-2 text-start transition ${r === loss ? 'bg-burgundy-900/60' : 'odd:bg-white/[0.015] hover:bg-white/[0.04]'}`}
            >
              <span className="font-display text-base text-danger-300" dir="ltr">-{r}%</span>
              <span className="font-display text-base text-success-300" dir="ltr">+{need(r).toFixed(0)}%</span>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function LeverageDemo() {
  const { t } = useLang();
  const levels = [1, 2, 5, 10, 20, 50, 100];
  const [lev, setLev] = useState(10);
  const [move, setMove] = useState(-2);
  const result = move * lev;
  const wiped = result <= -100;
  return (
    <Panel>
      <p className="eyebrow">{t('الرافعة المالية', 'Leverage')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('حركة صغيرة، أثر كبير', 'Small move, big impact')}</h3>
      <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label={t('الرافعة', 'Leverage')}>
        {levels.map((l) => (
          <button
            key={l}
            role="radio"
            aria-checked={l === lev}
            onClick={() => setLev(l)}
            className={`rounded-full border px-4 py-1.5 font-display text-base transition ${l === lev ? 'border-burgundy-400/60 bg-burgundy-800/70 text-snow' : 'hairline text-silver-300 hover:text-snow'}`}
          >
            {l}x
          </button>
        ))}
      </div>
      <div className="mt-6 grid items-center gap-6 md:grid-cols-2">
        <RangeField label={t('حركة السعر', 'Price move')} value={move} min={-5} max={5} step={0.5} onChange={setMove} display={`${move > 0 ? '+' : ''}${move}%`} />
        <div className={`rounded-2xl border p-5 text-center transition-colors duration-300 ${wiped ? 'border-danger-500/50 bg-danger-900/50' : result < 0 ? 'border-danger-500/25 bg-danger-900/25' : 'border-success-500/25 bg-success-900/25'}`}>
          <p className="text-xs text-silver-300">{t('الأثر على الهامش المستخدم', 'Effect on the margin used')}</p>
          <p className={`mt-1 font-display text-4xl ${result < 0 ? 'text-danger-300' : 'text-success-300'}`} dir="ltr">
            {wiped ? '-100%' : `${result > 0 ? '+' : ''}${result.toFixed(0)}%`}
          </p>
          {wiped && <p className="mt-2 text-xs text-danger-300">{t('خسارة كامل الهامش — وقد يُغلق المركز قسرياً قبل ذلك.', 'The entire margin is lost — and the position may be force-closed even earlier.')}</p>}
        </div>
      </div>
    </Panel>
  );
}

export default function M8() {
  const { t } = useLang();
  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('الأولوية الأولى', 'First priority')} title={t('حماية رأس المال قبل البحث عن الربح', 'Protect capital before seeking profit')}>
        <Prose>
          <p>
            {t(
              'إدارة المخاطر هي ما يسمح لك بالاستمرار. لا يمكن تجنب الخسائر في التداول، لكن يمكن التحكم في حجمها. القاعدة الشائعة هي ألا تتجاوز المخاطرة في الصفقة الواحدة نسبة صغيرة من رأس المال، مثل 1% إلى 2%.',
              'Risk management is what lets you stay in the game. Losses in trading cannot be avoided, but their size can be controlled. A common rule is to risk only a small share of capital per trade, such as 1% to 2%.',
            )}
          </p>
          <p>
            {t(
              'يُحسب حجم الصفقة من المبلغ الذي تقبل خسارته ومسافة وقف الخسارة — وليس من مدى ثقتك بالصفقة.',
              'Position size is derived from the amount you accept to lose and your stop distance — not from how confident you feel.',
            )}
          </p>
        </Prose>
      </LessonSection>
      <PositionCalculator />
      <DrawdownTable />
      <LeverageDemo />
      <LessonSection eyebrow={t('التنويع', 'Diversification')} title={t('لا تضع كل شيء في مكان واحد', 'Do not put everything in one place')}>
        <KeyPoints
          items={[
            t('وزّع المخاطرة على أصول أو استراتيجيات غير مترابطة بشدة.', 'Spread risk across assets or strategies that are not tightly correlated.'),
            t('انتبه لعدة صفقات على نفس الفكرة؛ فهي فعلياً صفقة واحدة كبيرة.', 'Several trades on the same idea are effectively one large trade.'),
            t('ضع حداً أقصى للخسارة اليومية أو الأسبوعية وتوقف عند بلوغه.', 'Set a maximum daily or weekly loss and stop when it is reached.'),
            t('التنويع يقلل المخاطر ولا يلغيها.', 'Diversification reduces risk; it does not remove it.'),
          ]}
        />
      </LessonSection>
      <Callout tone="danger" title={t('الخسائر جزء من التداول', 'Losses are part of trading')}>
        {t(
          'حتى مع أفضل إدارة للمخاطر قد تتوالى الخسائر. لا تتداول بأموال لا تستطيع تحمّل خسارتها، ولا توجد طريقة تضمن الربح.',
          'Even with the best risk management, losses can come in streaks. Never trade money you cannot afford to lose — no method guarantees profit.',
        )}
      </Callout>
    </div>
  );
}
