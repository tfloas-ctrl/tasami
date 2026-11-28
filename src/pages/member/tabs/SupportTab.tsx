import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, KeyRound, MessageCircle, Send, ShieldCheck } from 'lucide-react';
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
  const { me, messages, markMessagesRead } = useMemberData();
  const [code, setCode] = useState<string | null>(null);
  const [codeExpiry, setCodeExpiry] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { void markMessagesRead(); }, [markMessagesRead]);

  const linked = Boolean(me.telegram_chat_id);
  const inbox = useMemo(() => messages.filter((m) => m.direction === 'out'), [messages]);
  const sent = useMemo(() => messages.filter((m) => m.direction === 'in'), [messages]);

  const generate = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.rpc('create_telegram_link_code');
      if (error) throw error;
      const row = (Array.isArray(data) ? data[0] : data) as { code?: string; expires_at?: string } | null;
      if (!row?.code) throw new Error('no code');
      setCode(row.code);
      setCodeExpiry(row.expires_at ?? null);
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const send = async () => {
    const body = draft.trim();
    if (body.length < 2 || sending) return;
    setSending(true);
    try {
      const { error } = await supabase.from('member_messages').insert({ direction: 'in', body });
      if (error) throw error;
      setDraft('');
      toast(t('وصلت رسالتك إلى الإدارة.', 'Your message reached the administration.'), 'success');
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-6">
      <Panel glow className="noise">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-burgundy-600/20 blur-3xl" />
        <div className="relative">
          <p className="eyebrow"><MessageCircle className="h-3.5 w-3.5" />{t('التواصل مع الإدارة', 'Contact administration')}</p>
          <h2 className="mt-3 text-2xl font-semibold text-snow">{t('رسائل الإدارة', 'Messages from administration')}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-silver-400">
            {t('اربط حسابك ببوت تيليجرام الرسمي للتحدث مع الإدارة مباشرةً، وستصلك ردودها هنا وعلى تيليجرام معاً.',
              'Link your account to the official Telegram bot to chat with administration directly; replies arrive both here and on Telegram.')}
          </p>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t('ربط بوت تيليجرام', 'Telegram bot link')} eyebrow={linked ? t('مرتبط', 'LINKED') : t('غير مرتبط', 'NOT LINKED')} />
        {linked ? (
          <div className="flex items-start gap-3 rounded-2xl border border-success-500/25 bg-success-900/20 p-4 text-sm text-success-300">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{t('حسابك مرتبط بالبوت. افتح محادثة البوت في تيليجرام لمراسلة الإدارة، وستصلك ردودها هناك وعلى هذه الصفحة.',
              'Your account is linked. Open the bot chat on Telegram to message administration; replies arrive there and on this page.')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <ol className="space-y-2 text-sm leading-7 text-silver-300">
              <li>1. {t('أنشئ رمز الربط بالزر أدناه (صالح 10 دقائق ولمرة واحدة).', 'Create a link code with the button below (valid 10 minutes, single use).')}</li>
              <li>2. {t('افتح بوت المنصة في تيليجرام وأرسل:', 'Open the platform bot on Telegram and send:')} <code dir="ltr" className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs">/link YOUR-CODE</code></li>
              <li>3. {t('ستُربط المحادثة بحسابك فوراً.', 'The chat is then linked to your account instantly.')}</li>
            </ol>
            {code && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border hairline bg-ink/40 p-4">
                <KeyRound className="h-5 w-5 text-champagne-300" />
                <code dir="ltr" className="font-mono text-lg font-semibold tracking-widest text-snow">{code}</code>
                {codeExpiry && <span className="text-xs text-silver-500">{t('ينتهي', 'Expires')} {formatDate(codeExpiry, lang, true)}</span>}
                <Button size="sm" variant="secondary" icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} onClick={() => void copy()}>
                  {copied ? t('تم', 'Copied') : t('نسخ', 'Copy')}
                </Button>
              </div>
            )}
            <Button icon={<KeyRound className="h-4 w-4" />} loading={generating} onClick={() => void generate()}>
              {code ? t('إنشاء رمز جديد', 'Generate a new code') : t('إنشاء رمز الربط', 'Create link code')}
            </Button>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title={t('إرسال رسالة للإدارة', 'Send a message to administration')} />
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={4000} className="field resize-none"
          placeholder={t('اكتب استفسارك أو طلبك هنا…', 'Write your question or request…')} />
        <div className="mt-3 flex justify-end">
          <Button icon={<Send className="h-4 w-4" />} disabled={draft.trim().length < 2} loading={sending} onClick={() => void send()}>
            {t('إرسال', 'Send')}
          </Button>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t('سجل المحادثة', 'Conversation history')} />
        {inbox.length === 0 && sent.length === 0 ? (
          <EmptyState icon={<MessageCircle className="h-6 w-6" />} title={t('لا توجد رسائل بعد', 'No messages yet')}
            body={t('ستظهر رسائلك وردود الإدارة هنا.', 'Your messages and admin replies will appear here.')} />
        ) : (
          <ul className="space-y-3">
            {[
              ...inbox.map((m) => ({ ...m, mine: false as const })),
              ...sent.map((m) => ({ ...m, mine: true as const })),
            ].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((m) => (
              <li key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 ${m.mine ? 'bg-indigo-900/50 text-snow' : 'border hairline bg-white/[0.03] text-silver-200'}`}>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-silver-500">
                    {m.mine ? t('أنت', 'You') : t('الإدارة', 'Administration')} · {formatDate(m.created_at, lang, true)}
                  </p>
                  {m.body}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
