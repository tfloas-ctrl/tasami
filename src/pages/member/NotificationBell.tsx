import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { formatDate } from '@/lib/format';
import { useMemberData } from '@/pages/member/useMemberData';

export function NotificationBell() {
  const { t, lang } = useLang();
  const { navigate } = useRouter();
  const { notifications, derived, markRead, markAllRead } = useMemberData();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const latest = notifications.slice(0, 5);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="true"
        aria-label={t(`الإشعارات (${derived.unread} غير مقروء)`, `Notifications (${derived.unread} unread)`)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border hairline bg-white/[0.03] text-silver-200 transition hover:text-snow">
        <Bell className="h-[18px] w-[18px]" />
        {derived.unread > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-burgundy-500 px-1 text-[10px] font-semibold text-snow ring-2 ring-ink tabular-nums">
            {derived.unread > 99 ? '99+' : derived.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="glass-strong absolute end-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl shadow-luxe animate-fade-in">
          <div className="flex items-center justify-between border-b hairline px-4 py-3">
            <p className="text-sm font-semibold text-snow">{t('الإشعارات', 'Notifications')}</p>
            {derived.unread > 0 && (
              <button onClick={() => void markAllRead()} className="flex items-center gap-1.5 text-xs text-indigo-300 hover:text-snow">
                <CheckCheck className="h-3.5 w-3.5" />{t('تعليم الكل كمقروء', 'Mark all read')}
              </button>
            )}
          </div>
          {latest.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-silver-500">{t('لا توجد إشعارات بعد.', 'No notifications yet.')}</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {latest.map((n) => (
                <li key={n.id}>
                  <button onClick={() => { if (!n.read_at) void markRead(n.id); }}
                    className="flex w-full gap-3 border-b hairline px-4 py-3 text-start transition last:border-0 hover:bg-white/[0.03]">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? 'bg-transparent' : 'bg-burgundy-400 shadow-glow-burgundy'}`} />
                    <span className="min-w-0">
                      <span className={`block truncate text-sm ${n.read_at ? 'text-silver-300' : 'font-semibold text-snow'}`}>{t(n.title_ar, n.title_en)}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-silver-500">{t(n.body_ar, n.body_en)}</span>
                      <span className="mt-1 block text-[10px] text-silver-600">{formatDate(n.created_at, lang, true)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => { setOpen(false); navigate('/dashboard/notifications'); }}
            className="w-full border-t hairline px-4 py-3 text-center text-xs font-semibold text-indigo-300 transition hover:bg-white/[0.03] hover:text-snow">
            {t('عرض كل الإشعارات', 'View all notifications')}
          </button>
        </div>
      )}
    </div>
  );
}
