import { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { useAdminAction } from '../shared/hooks';
import { BilingualField } from '../shared/fields';
import { Notice, PageHeader, Panel } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';

const blank = { title_ar: '', title_en: '', body_ar: '', body_en: '' };

export default function AnnouncementsTab() {
  const { t } = useLang();
  const { run } = useAdminAction();
  const [draft, setDraft] = useState(blank);
  const [confirm, setConfirm] = useState(false);

  const titleOk = (v: string) => v.trim().length >= 2 && v.trim().length <= 140;
  const valid = titleOk(draft.title_ar) && titleOk(draft.title_en) && draft.body_ar.length <= 1000 && draft.body_en.length <= 1000;

  const send = async () => {
    const ok = await run(
      () => supabase.rpc('admin_broadcast', { p_title_ar: draft.title_ar.trim(), p_title_en: draft.title_en.trim(), p_body_ar: draft.body_ar.trim(), p_body_en: draft.body_en.trim() }),
      (count) => t(`أُرسل الإعلان إلى ${Number(count ?? 0)} عضو.`, `Announcement sent to ${Number(count ?? 0)} members.`),
    );
    if (ok) setDraft(blank);
    return ok;
  };

  return (
    <>
      <PageHeader eyebrow={t('التواصل', 'Communication')} title={t('الإعلانات', 'Announcements')}
        description={t('أرسل إشعاراً ثنائي اللغة يظهر في لوحة كل عضو نشط.', 'Send a bilingual notification to every active member’s dashboard.')} />
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3" title={t('إعلان جديد', 'New announcement')}>
          <div className="space-y-5">
            <BilingualField label={t('العنوان', 'Title')} ar={draft.title_ar} en={draft.title_en} maxLength={140}
              onChange={(v) => setDraft((c) => ({ ...c, title_ar: v.ar, title_en: v.en }))} hint={t('مطلوب باللغتين (2–140 حرفاً).', 'Required in both languages (2–140 characters).')} />
            <BilingualField label={t('النص', 'Message')} ar={draft.body_ar} en={draft.body_en} rows={6} maxLength={1000}
              onChange={(v) => setDraft((c) => ({ ...c, body_ar: v.ar, body_en: v.en }))} hint={t('حتى 1000 حرف.', 'Up to 1000 characters.')} />
            <Notice>{t('لا يمكن التراجع عن الإرسال. لا تضمّن وعوداً بأرباح أو روابط غير رسمية.', 'Sending cannot be undone. Do not include profit promises or unofficial links.')}</Notice>
            <div className="flex justify-end">
              <Button icon={<Send className="h-4 w-4" />} disabled={!valid} onClick={() => setConfirm(true)}>{t('مراجعة وإرسال', 'Review & send')}</Button>
            </div>
          </div>
        </Panel>
        <Panel className="lg:col-span-2" title={t('معاينة', 'Preview')}>
          <div className="space-y-3">
            {(['ar', 'en'] as const).map((l) => (
              <div key={l} dir={l === 'ar' ? 'rtl' : 'ltr'} className="rounded-2xl border hairline bg-ink/60 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burgundy-900/70 text-burgundy-300"><Megaphone className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-snow">{(l === 'ar' ? draft.title_ar : draft.title_en) || (l === 'ar' ? 'عنوان الإعلان' : 'Announcement title')}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-silver-400">{l === 'ar' ? draft.body_ar : draft.body_en}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <ConfirmAction open={confirm} onClose={() => setConfirm(false)} title={t('تأكيد الإرسال', 'Confirm broadcast')}
        body={t('سيصل هذا الإعلان إلى جميع الأعضاء النشطين فوراً.', 'This announcement will reach all active members immediately.')}
        confirmLabel={t('إرسال الآن', 'Send now')} note="none" onConfirm={send} />
    </>
  );
}
