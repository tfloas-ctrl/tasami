import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Callout, LessonSection, Panel, Prose } from '../LessonKit';

const cycle = [
  { ar: 'تفاؤل', en: 'Optimism', y: 60, note: ['بداية الصعود، ثقة معتدلة.', 'Early rise, moderate confidence.'] },
  { ar: 'حماس', en: 'Excitement', y: 40, note: ['الأرباح تظهر وتزداد الرغبة بالمزيد.', 'Gains appear and appetite grows.'] },
  { ar: 'نشوة', en: 'Euphoria', y: 14, note: ['أقصى مخاطرة — شعور بأن الخسارة مستحيلة.', 'Maximum risk — feeling that losing is impossible.'] },
  { ar: 'قلق', en: 'Anxiety', y: 34, note: ['أول تراجع يُفسَّر كأمر مؤقت.', 'The first drop is dismissed as temporary.'] },
  { ar: 'إنكار', en: 'Denial', y: 52, note: ['الاحتفاظ بالخاسر على أمل العودة.', 'Holding a loser hoping it comes back.'] },
  { ar: 'خوف', en: 'Fear', y: 72, note: ['قرارات متسرعة تحت الضغط.', 'Hasty decisions under pressure.'] },
  { ar: 'استسلام', en: 'Capitulation', y: 90, note: ['البيع بأي سعر للتخلص من الألم.', 'Selling at any price to end the pain.'] },
  { ar: 'أمل', en: 'Hope', y: 74, note: ['هدوء تدريجي وإعادة تقييم.', 'Gradual calm and reassessment.'] },
];

const cards = [
  {
    ar: 'الخوف',
    en: 'Fear',
    sym: ['تغلق الصفقة مبكراً أو تتردد في تنفيذ خطتك.', 'You exit too early or hesitate to follow your plan.'],
    fix: ['حدد المخاطرة مسبقاً بحجم صغير يمكنك تقبّله، ثم دع الخطة تعمل.', 'Define risk in advance at a size you can accept, then let the plan work.'],
  },
  {
    ar: 'الطمع',
    en: 'Greed',
    sym: ['تكبّر حجم الصفقة أو تلغي هدفك أملاً بالمزيد.', 'You size up or cancel your target hoping for more.'],
    fix: ['التزم بأهداف وحجم ثابتين مكتوبين قبل الدخول.', 'Stick to targets and size written down before entry.'],
  },
  {
    ar: 'تداول الانتقام',
    en: 'Revenge trading',
    sym: ['بعد خسارة، تدخل فوراً لتعويضها.', 'After a loss, you jump right back in to win it back.'],
    fix: ['توقف بعد عدد محدد من الخسائر، وراجع ما حدث قبل أي صفقة جديدة.', 'Stop after a set number of losses and review before any new trade.'],
  },
  {
    ar: 'القرار الاندفاعي',
    en: 'Impulsive decisions',
    sym: ['تدخل بسبب خبر أو حركة مفاجئة دون خطة.', 'You enter on a headline or sudden move without a plan.'],
    fix: ['اسأل: هل تحقق شروط خطتي؟ إن لم تكن متأكداً فلا تدخل.', 'Ask: does this meet my plan? If unsure, stay out.'],
  },
  {
    ar: 'الخوف من الفوات',
    en: 'FOMO',
    sym: ['تلاحق السعر بعد أن تحرك كثيراً.', 'You chase price after it already moved a lot.'],
    fix: ['الفرص تتكرر. فوات حركة أفضل من دخول متأخر بمخاطرة عالية.', 'Opportunities recur. Missing a move beats a late, high-risk entry.'],
  },
  {
    ar: 'الثقة المفرطة',
    en: 'Overconfidence',
    sym: ['بعد سلسلة أرباح تتجاهل قواعدك.', 'After a winning streak you ignore your rules.'],
    fix: ['حافظ على نفس حجم المخاطرة مهما كانت النتائج الأخيرة.', 'Keep the same risk size regardless of recent results.'],
  },
];

function FlipCard({ card }: { card: (typeof cards)[number] }) {
  const { t } = useLang();
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      aria-pressed={flipped}
      className="group h-56 w-full text-start [perspective:1200px]"
    >
      <div className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d]" style={{ transform: flipped ? 'rotateY(180deg)' : 'none' }}>
        <div className="absolute inset-0 flex flex-col justify-between rounded-3xl border hairline bg-gradient-to-b from-burgundy-900/60 to-ink p-6 [backface-visibility:hidden]">
          <div>
            <p className="text-xs font-semibold text-burgundy-300">{t('العاطفة', 'Emotion')}</p>
            <p className="mt-2 text-xl font-semibold text-snow">{t(card.ar, card.en)}</p>
            <p className="mt-3 text-sm leading-7 text-silver-300">{t(card.sym[0], card.sym[1])}</p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs text-silver-400 group-hover:text-snow">
            <RotateCcw className="h-3.5 w-3.5" />
            {t('ماذا تفعل بدلاً من ذلك؟', 'What to do instead?')}
          </span>
        </div>
        <div className="absolute inset-0 flex flex-col justify-between rounded-3xl border border-indigo-400/30 bg-gradient-to-b from-indigo-800/70 to-ink p-6 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div>
            <p className="text-xs font-semibold text-indigo-300">{t('بدلاً من ذلك', 'Instead')}</p>
            <p className="mt-3 text-[15px] leading-7 text-snow">{t(card.fix[0], card.fix[1])}</p>
          </div>
          <span className="text-xs text-silver-400">{t(card.ar, card.en)}</span>
        </div>
      </div>
    </button>
  );
}

function EmotionCycle() {
  const { t } = useLang();
  const [active, setActive] = useState(2);
  const W = 640;
  const H = 200;
  const xs = cycle.map((_, i) => 30 + (i / (cycle.length - 1)) * (W - 60));
  const ys = cycle.map((c) => (c.y / 100) * (H - 30) + 15);
  let d = `M${xs[0]} ${ys[0]}`;
  for (let i = 1; i < xs.length; i += 1) {
    const mx = (xs[i - 1] + xs[i]) / 2;
    d += ` C${mx} ${ys[i - 1]} ${mx} ${ys[i]} ${xs[i]} ${ys[i]}`;
  }
  const item = cycle[active];
  return (
    <Panel>
      <p className="eyebrow">{t('دورة المشاعر', 'Emotion cycle')}</p>
      <h3 className="mt-2 text-lg font-semibold">{t('كيف تتبدل المشاعر مع حركة السعر', 'How emotions shift with price')}</h3>
      <div dir="ltr" className="mt-6 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H + 30}`} className="h-auto w-full min-w-[520px]">
          <path d={d} fill="none" stroke="url(#m9g)" strokeWidth={3} />
          <defs>
            <linearGradient id="m9g" x1="0" x2="1">
              <stop offset="0" stopColor="#4ADE80" />
              <stop offset=".3" stopColor="#CDB48A" />
              <stop offset=".75" stopColor="#FB7185" />
              <stop offset="1" stopColor="#9DA8FB" />
            </linearGradient>
          </defs>
          {cycle.map((c, i) => (
            <g key={c.en} className="cursor-pointer" onClick={() => setActive(i)}>
              <circle cx={xs[i]} cy={ys[i]} r={18} fill="transparent" />
              <circle cx={xs[i]} cy={ys[i]} r={i === active ? 8 : 5} fill={i === active ? '#F5F3F7' : '#08090D'} stroke="#D7D4DD" strokeWidth={1.5} style={{ transition: 'all .3s' }} />
              <text x={xs[i]} y={H + 22} textAnchor="middle" fontSize={11} fontWeight={i === active ? 700 : 400} fill={i === active ? '#F5F3F7' : '#9A94A6'}>
                {t(c.ar, c.en)}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {cycle.map((c, i) => (
          <button key={c.en} onClick={() => setActive(i)} aria-pressed={i === active} className={`rounded-full px-3 py-1 text-xs transition ${i === active ? 'bg-white/10 text-snow' : 'text-silver-400 hover:text-snow'}`}>
            {t(c.ar, c.en)}
          </button>
        ))}
      </div>
      <p key={active} className="mt-4 animate-fade-in rounded-2xl border hairline bg-ink/50 px-4 py-3 text-sm text-silver-200" aria-live="polite">
        <span className="font-semibold text-snow">{t(item.ar, item.en)}: </span>
        {t(item.note[0], item.note[1])}
      </p>
    </Panel>
  );
}

export default function M9() {
  const { t } = useLang();
  return (
    <div className="space-y-14">
      <LessonSection eyebrow={t('العقل قبل الشارت', 'Mind before chart')} title={t('أكبر خصم للمتداول غالباً هو نفسه', "A trader's toughest opponent is often themselves")}>
        <Prose>
          <p>
            {t(
              'الخوف والطمع مشاعر طبيعية، لكنها تدفع إلى قرارات تخالف الخطة: إغلاق مبكر، أو تمسّك بخاسر، أو مضاعفة الحجم بعد خسارة. الانضباط يعني تنفيذ ما خططت له حتى عندما تكون مشاعرك عكس ذلك، والصبر يعني انتظار الظروف المناسبة بدلاً من التداول لمجرد التداول.',
              'Fear and greed are natural, but they push decisions that break the plan: exiting early, holding a loser, or doubling size after a loss. Discipline means executing your plan even when your feelings say otherwise; patience means waiting for the right conditions instead of trading for its own sake.',
            )}
          </p>
        </Prose>
      </LessonSection>
      <EmotionCycle />
      <LessonSection eyebrow={t('اقلب البطاقة', 'Flip the card')} title={t('العاطفة وما يجب فعله بدلاً منها', 'The emotion, and what to do instead')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <FlipCard key={c.en} card={c} />
          ))}
        </div>
      </LessonSection>
      <Callout tone="info" title={t('عادة مفيدة', 'A helpful habit')}>
        {t(
          'دوّن كل صفقة في سجل: سبب الدخول، والمشاعر، والنتيجة. مراجعة السجل تكشف الأنماط السلوكية أكثر من أي مؤشر. وتذكّر أن الخسائر واردة حتى مع الانضباط الكامل.',
          'Log every trade: reason for entry, emotions and outcome. Reviewing the journal reveals behavioral patterns better than any indicator. Remember that losses can still occur with perfect discipline.',
        )}
      </Callout>
    </div>
  );
}
