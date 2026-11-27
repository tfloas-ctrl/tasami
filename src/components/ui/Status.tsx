import type { ReactNode } from 'react';
import { Inbox, Loader2 } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { statusMeta } from '@/lib/format';

const tones = {
  success: 'bg-success-900/50 text-success-300 border-success-500/25',
  warning: 'bg-warning-900/50 text-warning-300 border-warning-500/25',
  danger: 'bg-danger-900/50 text-danger-300 border-danger-500/25',
  info: 'bg-indigo-800/50 text-indigo-200 border-indigo-400/25',
  neutral: 'bg-white/5 text-silver-300 border-white/10',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useLang();
  const meta = statusMeta[status] ?? { ar: status, en: status, tone: 'neutral' as const };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[meta.tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {t(meta.ar, meta.en)}
    </span>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-silver-400">
      <Loader2 className="h-5 w-5 animate-spin text-indigo-300" />
      {label}
    </div>
  );
}

export function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-900/60 text-indigo-300">{icon ?? <Inbox className="h-6 w-6" />}</div>
      <h3 className="text-base font-semibold text-snow">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm text-silver-400">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLang();
  return (
    <div className="rounded-2xl border border-danger-500/25 bg-danger-900/30 px-5 py-4 text-sm text-danger-300">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ms-3 font-semibold underline underline-offset-4 hover:text-snow">
          {t('إعادة المحاولة', 'Retry')}
        </button>
      )}
    </div>
  );
}
