import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Link2, MessageCircle, Send, ShieldAlert, Smartphone } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState, Spinner } from '@/components/ui/Status';
import { useToast } from '@/components/ui/Toast';
import { Panel, PanelHeader } from '@/pages/member/ui';
import { useMemberData } from '@/pages/member/useMemberData';

export default function SupportTab() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { me, messages, reloadPerf, markMessagesRead } = useMemberData();
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [codeExpiry, setCodeExpiry] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);

  const linked = !!me.telegram_chat_id;

  const generateCode = async () => {
    if (linking) return;
    setLinking(true);
    try {
      const { data, error } = await supabase.rpc('create_telegram_link_code');
      if (error) throw error;
      setLinkCode(String(data ?? ''));
      setCodeExpiry(new Date(Date.now() + 10 * 60000).toISOString());
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      setLinking(false);
    }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const { error } = await supabase.from('member_messages').insert({ direction: 'in', body: text });
      if (error) throw error;
      setBody('');
      await reloadPerf();
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      setSending(false);
    }
  };

  const conversation = messages.slice().reverse();

  useEffect(() => {
    void markMessagesRead();
  }, [markMessagesRead]);

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow"><MessageCircle className="h-3.5 w-3.5" />{t('قناة التواصل الخاصة', 'Private support channel')}</p>
            <h2 className="mt-3 text-xl font-semibold text-snow">{t('رابط حسابك في تيليجرام', 'Link your Telegram account')}</h2>
            <p className="mt-2 max-w-lg text-sm leading-7 text-silver-400">
              {t('اربط حسابك لتصلك رسائل الإدارة وردودها فوراً عبر تيليجرام، ولتتمكن من مراسلة الإدارة مباشرة من البوت.',
                'Link your account to receive admin messages and replies instantly via Telegram, and to message the administration directly from the bot.')}
            </p>
          </div>
          <Smartphone className="hidden h-12 w-12 shrink-0 text-indigo-300/70 sm:block" />
        </div>

        {linked ? (
          <div className="relative mt-5 flex items-center gap-3 rounded-2xl border border-success-500/25 bg-success-900/25 p-4 text-sm text-success-300">
            <Link2 className="h-5 w-5 shrink-0" />
            {t('حسابك مرتبط بتيليجرام بالفعل. يمكنك التحدث مع الإدارة من داخل البوت.', 'Your account is linked to Telegram. You can chat with the administration inside the bot.')}
          </div>
        ) : (
          <div className="relative mt-5 space-y-4 rounded-2xl border hairline bg-ink/40 p-4 sm:p-5">
            <ol className="space-y-2 text-sm leading-7 text-silver-300">
              <li>{t('1. اضغط الزر لإنشاء رمز ربط صالح لمدة 10 دقائق.', '1. Press the button to create a link code valid for 10 minutes.')}</li>
              <li>{t('2. افتح بوت تيليجرام الخاص بالمنصة وأرسل الأمر /link مع الرمز.', '2. Open the platform bot on Telegram and send the /link command with the code.')}</li>
              <li>{t('3. ستظهر رسالة تأكيد عند نجاح الربط.', '3. A confirmation message appears once linking succeeds.')}</li>
            </ol>
            {linkCode && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-400/30 bg-indigo-900/30 p-3">
                <span className="font-mono text-2xl font-semibold tracking-[0.3em] text-snow" dir="ltr">{linkCode}</span>
                <span className="text-[11px] text-silver-500">{t(`ينتهي ${formatDate(codeExpiry, lang, true)}`, `Expires ${formatDate(codeExpiry, lang, true)}`)}</span>
                <button
                  onClick={() => {
                    void navigator.clipboard.writeText(linkCode);
                    toast(t('تم نسخ الرمز.', 'Code copied.'), 'success');
                  }}
                  className="ms-auto inline-flex items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs font-semibold text-silver-200 transition hover:text-snow"
                >
                  <Copy className="h-3.5 w-3.5" />{t('نسخ', 'Copy')}
                </button>
              </div>
            )}
            <Button onClick={() => void generateCode()} loading={linking} icon={<Link2 className="h-4 w-4" />}>
              {linkCode ? t('إنشاء رمز جديد', 'Generate a new code') : t('إنشاء رمز ربط', 'Create link code')}
            </Button>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title={t('محادثتك مع الإدارة', 'Your conversation with the administration')} />
        {conversation.length === 0 ? (
          <EmptyState icon={<MessageCircle className="h-6 w-6" />} title={t('لا توجد رسائل بعد', 'No messages yet')}
            body={t('اكتب رسالتك أدناه وستصل الإدارة مباشرة، وسيصلك الرد هنا وفي تيليجرام.', 'Write a message below and it will reach the administration directly; the reply will arrive here and on Telegram.')} />
        ) : (
          <ul className="max-h-[460px] space-y-3 overflow-y-auto pe-1">
            {conversation.map((m) => {
              const mine = m.direction === 'in';
              return (
                <li key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-7 sm:max-w-[70%] ${
                    mine ? 'glass text-silver-200' : 'border border-burgundy-400/25 bg-burgundy-900/40 text-snow'
                  }`}>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className="mt-2 text-[10px] text-silver-500">{formatDate(m.created_at, lang, true)}{!mine && !m.read_at ? ` · ${t('جديد', 'New')}` : ''}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={send} className="mt-5 flex items-end gap-3 border-t hairline pt-5">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={t('اكتب رسالتك للإدارة…', 'Write your message to the administration…')}
            className="min-h-[52px] flex-1 resize-none rounded-2xl border hairline bg-ink/50 px-4 py-3 text-sm text-snow placeholder:text-silver-600 focus:border-indigo-400/50 focus:outline-none"
          />
          <Button type="submit" disabled={!body.trim()} loading={sending} icon={<Send className="h-4 w-4" />}>
            {t('إرسال', 'Send')}
          </Button>
        </form>
      </Panel>

      <div className="flex gap-3 rounded-2xl border border-warning-500/20 bg-warning-900/20 p-4 text-xs leading-6 text-silver-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-300" />
        <p>{t('الرسائل تُنقل إلى إدارة المنصة فقط. لا تشارك بيانات بطاقتك أو كلمات المرور في أي رسالة.',
          'Messages are delivered to platform administration only. Never share card details or passwords in any message.')}</p>
      </div>
    </div>
  );
}
