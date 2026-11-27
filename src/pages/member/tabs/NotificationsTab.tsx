import { useCallback, useState } from 'react';
import { CheckCheck, Bell } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Status';
import { useToast } from '@/components/ui/Toast';
import { Chip } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';

export default function NotificationsTab() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { notifications, derived, markRead, markAllRead } = useMemberData();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [marking, setMarking] = useState(false);

  const list = filter === 'unread' ? notifications.filter((n) => !n.read_at) : notifications;

  const onMarkAll = useCallback(async () => {
    setMarking(true);
    const ok = await markAllRead();
    setMarking(false);
    if (!ok) toast(t('تعذر تحديث الإشعارات.', 'Could not update notifications.'), 'error');
  }, [markAllRead, toast, t]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>{t('الكل', 'All')}</Chip>
          <Chip active={filter === 'unread'} onClick={() => setFilter('unread')}>{t(`غير المقروء (${derived.unread})`, `Unread (${derived.unread})`)}</Chip>
        </div>
        <Button size="sm" variant="secondary" disabled={derived.unread === 0} loading={marking} onClick={() => void onMarkAll()} icon={<CheckCheck className="h-4 w-4" />}>
          {t('تعليم الكل كمقروء', 'Mark all as read')}
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" />} title={filter === 'unread' ? t('لا توجد إشعارات غير مقروءة', 'No unread notifications') : t('لا توجد إشعارات بعد', 'No notifications yet')}
          body={t('ستصلك هنا تحديثات حسابك وطلباتك.', 'Updates about your account and requests will appear here.')} />
      ) : (
        <ul className="space-y-3">
          {list.map((n) => {
            const unread = !n.read_at;
            return (
              <li key={n.id} className={`relative overflow-hidden rounded-2xl p-4 transition sm:p-5 ${unread ? 'glass-strong gradient-border' : 'glass opacity-80'}`}>
                {unread && <span className="absolute inset-y-0 start-0 w-1 bg-gradient-to-b from-burgundy-400 to-indigo-400" />}
                <div className="flex items-start gap-4">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${unread ? 'bg-burgundy-800/60 text-burgundy-200' : 'bg-white/5 text-silver-500'}`}><Bell className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm ${unread ? 'font-semibold text-snow' : 'text-silver-200'}`}>{t(n.title_ar, n.title_en)}</h3>
                      {unread && <span className="rounded-full bg-burgundy-600/70 px-2 py-0.5 text-[10px] font-semibold text-snow">{t('جديد', 'New')}</span>}
                    </div>
                    {(n.body_ar || n.body_en) && <p className="mt-1.5 text-sm leading-7 text-silver-400">{t(n.body_ar, n.body_en)}</p>}
                    <p className="mt-2 text-[11px] text-silver-600">{formatDate(n.created_at, lang, true)}</p>
                  </div>
                  {unread && (
                    <button onClick={() => void markRead(n.id)} className="shrink-0 rounded-full border hairline px-3 py-1.5 text-[11px] font-semibold text-silver-300 transition hover:border-indigo-400/50 hover:text-snow">
                      {t('تعليم كمقروء', 'Mark read')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
