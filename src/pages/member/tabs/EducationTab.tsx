import { Bookmark, CheckCircle2, Circle, GraduationCap, PlayCircle } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link } from '@/lib/router';
import { educationModules } from '@/lib/education';
import { buttonClass } from '@/components/ui/Button';
import { Panel, PanelHeader } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';

export default function EducationTab() {
  const { t } = useLang();
  const { progress } = useMemberData();
  const completed = new Set(progress.filter((p) => p.completed).map((p) => p.module_key));
  const saved = new Set(progress.filter((p) => p.saved).map((p) => p.module_key));
  const total = educationModules.length;
  const done = educationModules.filter((m) => completed.has(m.key)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = educationModules.find((m) => !completed.has(m.key));
  const savedModules = educationModules.filter((m) => saved.has(m.key));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="edu-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#93B4FD" />
                  <stop offset="1" stopColor="#7480F5" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(215,212,221,.08)" strokeWidth="8" />
              <circle cx="60" cy="60" r={radius} fill="none" stroke="url(#edu-ring)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct / 100)} className="transition-all duration-1000" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl text-snow">{pct}%</span>
              <span className="text-[11px] text-silver-500">{t(`${done} من ${total}`, `${done} of ${total}`)}</span>
            </div>
          </div>
          <div className="text-center sm:text-start">
            <p className="eyebrow"><GraduationCap className="h-3.5 w-3.5" />{t('أكاديمية التسامي', 'TASAMI Academy')}</p>
            <h2 className="mt-3 text-xl font-semibold text-snow">
              {done === total ? t('أتممت جميع الوحدات', 'You completed every module') : done === 0 ? t('ابدأ رحلتك التعليمية', 'Begin your learning journey') : t('تقدّم ثابت، تابع التعلّم', 'Steady progress — keep going')}
            </h2>
            {next && (
              <Link to={`/academy/${next.key}`} className={`${buttonClass('primary', 'sm')} mt-5`}>
                <PlayCircle className="h-4 w-4" />{t(`متابعة: ${next.title_ar}`, `Continue: ${next.title_en}`)}
              </Link>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader title={t('الوحدات', 'Modules')} />
          <ul className="divide-y divide-white/5">
            {educationModules.map((m) => {
              const isDone = completed.has(m.key);
              return (
                <li key={m.key}>
                  <Link to={`/academy/${m.key}`} className="group flex items-center gap-3 py-3">
                    {isDone ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success-400" /> : <Circle className="h-5 w-5 shrink-0 text-silver-600" />}
                    <span className="w-6 font-display text-sm text-silver-500">{String(m.index).padStart(2, '0')}</span>
                    <span className={`flex-1 text-sm transition group-hover:text-snow ${isDone ? 'text-silver-300' : 'text-silver-100'}`}>{t(m.title_ar, m.title_en)}</span>
                    {saved.has(m.key) && <Bookmark className="h-4 w-4 fill-current text-burgundy-300" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader title={t('الدروس المحفوظة', 'Saved lessons')} />
          {savedModules.length === 0 ? (
            <p className="py-6 text-center text-sm text-silver-500">{t('لم تحفظ أي درس بعد. احفظ الدروس من الأكاديمية للعودة إليها لاحقاً.', 'No saved lessons yet. Save lessons in the academy to revisit them later.')}</p>
          ) : (
            <ul className="space-y-2">
              {savedModules.map((m) => (
                <li key={m.key}>
                  <Link to={`/academy/${m.key}`} className="block rounded-2xl border hairline bg-ink/40 p-4 transition hover:border-indigo-400/40">
                    <p className="text-sm font-semibold text-snow">{t(m.title_ar, m.title_en)}</p>
                    <p className="mt-1 text-xs leading-6 text-silver-500">{t(m.summary_ar, m.summary_en)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
