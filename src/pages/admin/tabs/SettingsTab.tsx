import { useEffect, useState } from 'react';
import { Bot, Database, RefreshCw, Send } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { Button } from '@/components/ui/Button';
import { fetchTelegramStatus } from '../shared/data';
import { useQuery } from '../shared/hooks';
import { BilingualField, TextField, parseNullableNumber } from '../shared/fields';
import { ConfigBadge, Notice, PageHeader, Panel, Toggle } from '../shared/ui';
import { ListEditor } from '../shared/ListEditor';
import { SettingsGroup, useSettingDraft, useSettingsSaver } from '../shared/settingsDraft';
import { ConfirmAction } from '../shared/ConfirmAction';

function TelegramPanel() {
  const { t } = useLang();
  const status = useQuery(fetchTelegramStatus, []);
  const s = status.data;
  const unknown = !status.loading && !s;
  const rows: Array<[string, boolean, string]> = [
    [t('رمز البوت', 'Bot token'), !!s?.bot_token, t('TELEGRAM_BOT_TOKEN — من @BotFather بعد إنشاء البوت.', 'TELEGRAM_BOT_TOKEN — from @BotFather after creating the bot.')],
    [t('معرّف محادثة المالك', 'Owner chat ID'), !!s?.owner_chat, t('TELEGRAM_OWNER_CHAT_ID — رقم محادثتك الخاصة مع البوت لتصلك التنبيهات.', 'TELEGRAM_OWNER_CHAT_ID — your private chat id with the bot, where alerts are sent.')],
    [t('سر الـ Webhook', 'Webhook secret'), !!s?.webhook_secret, t('TELEGRAM_WEBHOOK_SECRET — نص عشوائي طويل يحمي أوامر الاعتماد عبر تيليجرام.', 'TELEGRAM_WEBHOOK_SECRET — a long random string protecting approval commands from Telegram.')],
  ];
  return (
    <Panel title={t('تيليجرام', 'Telegram')} description={t('تنبيهات فورية للمالك عند التسجيل والإيداع والسحب، مع إمكانية الاعتماد من تيليجرام.', 'Instant owner alerts for registrations, deposits and withdrawals, with approval from Telegram.')}
      actions={<Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={status.loading} onClick={status.reload}>{t('تحديث', 'Refresh')}</Button>}>
      <ul className="divide-y divide-white/[0.06]">
        {rows.map(([label, ok, help]) => (
          <li key={label} className="flex items-start justify-between gap-4 py-3">
            <div>
              <p className="flex items-center gap-2 text-sm text-snow"><Send className="h-3.5 w-3.5 text-indigo-300" />{label}</p>
              <p className="mt-1 text-xs leading-relaxed text-silver-500" dir="auto">{help}</p>
            </div>
            {status.loading ? <span className="text-xs text-silver-500">…</span> : <ConfigBadge ok={ok} unknown={unknown} />}
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <Notice tone="info">{t('تُضاف هذه القيم كأسرار في إعدادات الخادم (Edge Function secrets) ولا تُحفظ في المتصفح أبداً.', 'These values are added as server secrets (Edge Function secrets) and are never stored in the browser.')}</Notice>
      </div>
    </Panel>
  );
}

function IntegrationsGroup() {
  const { t } = useLang();
  const source = useSettingDraft('market_data_source');
  const { commit, pending } = useSettingsSaver();
  const value = String(source.draft ?? '');
  return (
    <SettingsGroup title={t('مصادر البيانات والذكاء الاصطناعي', 'Data & AI')} dirty={source.dirty} pending={pending} onSave={() => commit([['market_data_source', value.trim()]])}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <TextField label={t('مصدر بيانات السوق', 'Market data source')} value={value} onChange={(v) => source.setDraft(v)} dir="ltr" placeholder="e.g. TradingView, Twelve Data"
            hint={t('يُعرض كمرجع للبيانات. اتركه فارغاً إن كانت البيانات تجريبية.', 'Shown as the data attribution. Leave empty if data is sample data.')} />
        </div>
        <span className={`mt-7 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${value.trim() ? 'border-success-500/25 bg-success-900/50 text-success-300' : 'border-warning-500/25 bg-warning-900/50 text-warning-300'}`}>
          <Database className="h-3 w-3" />{value.trim() ? t('مصدر محدد', 'Source set') : t('بيانات تجريبية', 'Sample data')}
        </span>
      </div>
      <div className="flex items-start gap-3 rounded-xl border hairline bg-white/[0.02] p-4">
        <Bot className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
        <div>
          <p className="text-sm font-semibold text-snow">TMF Intelligence</p>
          <p className="mt-1 text-xs leading-relaxed text-silver-400">{t('واجهة توضيحية — لم يتم ربط مزود ذكاء اصطناعي', 'Demo interface — no AI provider connected')}</p>
        </div>
      </div>
    </SettingsGroup>
  );
}

function PaymentsGroup() {
  const { t } = useLang();
  const { settings } = useSettings();
  const methods = useSettingDraft('deposit_methods');
  const instructions = useSettingDraft('deposit_instructions');
  const processing = useSettingDraft('withdrawal_processing');
  const min = useSettingDraft('withdrawal_min');
  const fee = useSettingDraft('withdrawal_fee');
  const [minText, setMinText] = useState(min.draft === null || min.draft === undefined ? '' : String(min.draft));
  const [feeText, setFeeText] = useState(fee.draft === null || fee.draft === undefined ? '' : String(fee.draft));
  const { commit, pending } = useSettingsSaver();

  useEffect(() => setMinText(min.draft === null || min.draft === undefined ? '' : String(min.draft)), [min.draft]);
  useEffect(() => setFeeText(fee.draft === null || fee.draft === undefined ? '' : String(fee.draft)), [fee.draft]);

  const minValue = parseNullableNumber(minText);
  const feeValue = parseNullableNumber(feeText);
  const list = ((methods.draft ?? []) as string[]).map((m) => ({ name: m }));
  const numbersInvalid = minValue === 'invalid' || feeValue === 'invalid' || (typeof minValue === 'number' && minValue < 0) || (typeof feeValue === 'number' && feeValue < 0);
  const methodsInvalid = list.some((m) => !m.name.trim());
  const dirty = methods.dirty || instructions.dirty || processing.dirty || minValue !== (min.draft ?? null) || feeValue !== (fee.draft ?? null);
  const inst = instructions.draft ?? { ar: '', en: '' };
  const proc = processing.draft ?? { ar: '', en: '' };

  return (
    <SettingsGroup title={t('المدفوعات', 'Payments')} dirty={dirty} pending={pending}
      error={numbersInvalid ? t('أدخل أرقاماً صحيحة غير سالبة.', 'Enter valid non-negative numbers.') : methodsInvalid ? t('اسم الطريقة لا يكون فارغاً.', 'Method name cannot be empty.') : null}
      onSave={() => commit([
        ['deposit_methods', list.map((m) => m.name.trim())], ['deposit_instructions', inst], ['withdrawal_processing', proc],
        ['withdrawal_min', minValue === 'invalid' ? null : minValue], ['withdrawal_fee', feeValue === 'invalid' ? null : feeValue],
      ])}>
      <div>
        <span className="label">{t('العملة', 'Currency')}</span>
        <p className="flex items-center justify-between rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-sm text-silver-300">
          <span dir="ltr" className="font-display tracking-widest text-snow">{settings.currency || 'SAR'}</span>
          <span className="text-xs text-silver-500">{t('ثابتة: الريال السعودي', 'Fixed: Saudi Riyal')}</span>
        </p>
      </div>
      <div>
        <span className="label">{t('طرق الإيداع', 'Deposit methods')}</span>
        <ListEditor<{ name: string }> items={list} onChange={(next) => methods.setDraft(next.map((m) => m.name))} create={() => ({ name: '' })}
          addLabel={t('إضافة طريقة', 'Add method')} summary={(m) => m.name} max={12}
          render={(item, update) => <input value={item.name} onChange={(event) => update({ name: event.target.value })} className="field" maxLength={60} />} />
      </div>
      <BilingualField label={t('تعليمات الإيداع', 'Deposit instructions')} ar={inst.ar} en={inst.en} rows={3} onChange={(v) => instructions.setDraft(v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t('الحد الأدنى للسحب', 'Minimum withdrawal')} value={minText} onChange={setMinText} inputMode="decimal" dir="ltr" hint={t('فارغ = بدون حد أدنى.', 'Empty = no minimum.')} />
        <TextField label={t('رسوم السحب', 'Withdrawal fee')} value={feeText} onChange={setFeeText} inputMode="decimal" dir="ltr" hint={t('مبلغ ثابت بالريال. فارغ = بدون رسوم.', 'Flat SAR amount. Empty = no fee.')} />
      </div>
      <BilingualField label={t('مدة معالجة السحب', 'Withdrawal processing time')} ar={proc.ar} en={proc.en} onChange={(v) => processing.setDraft(v)} />
    </SettingsGroup>
  );
}

function MaintenancePanel() {
  const { t } = useLang();
  const { settings } = useSettings();
  const { commit } = useSettingsSaver();
  const [confirm, setConfirm] = useState(false);
  const on = !!settings.maintenance_mode;
  return (
    <Panel title={t('وضع الصيانة', 'Maintenance mode')} description={t('يعرض رسالة صيانة للزوار ويوقف الطلبات الجديدة مؤقتاً.', 'Shows a maintenance notice to visitors and temporarily pauses new requests.')}>
      <Toggle checked={on} onChange={() => setConfirm(true)} label={on ? t('مفعّل', 'Enabled') : t('متوقف', 'Disabled')} />
      <ConfirmAction open={confirm} onClose={() => setConfirm(false)} note="none" variant={on ? 'success' : 'danger'}
        title={on ? t('إيقاف وضع الصيانة', 'Disable maintenance') : t('تفعيل وضع الصيانة', 'Enable maintenance')}
        body={on ? t('سيعود الموقع للعمل الطبيعي.', 'The site will return to normal operation.') : t('سيرى الزوار والأعضاء رسالة صيانة.', 'Visitors and members will see a maintenance notice.')}
        confirmLabel={t('تأكيد', 'Confirm')} onConfirm={() => commit([['maintenance_mode', !on]])} />
    </Panel>
  );
}

function SubscriptionPaymentsGroup() {
  const { t, lang } = useLang();
  const usdtWallet = useSettingDraft('usdt_wallet_address');
  const usdtNetwork = useSettingDraft('usdt_network');
  const usdtRate = useSettingDraft('usdt_rate_note');
  const sawaNumber = useSettingDraft('sawa_payment_number');
  const sawaInstructions = useSettingDraft('sawa_payment_instructions');
  const { commit, pending } = useSettingsSaver();
  const wallet = String(usdtWallet.draft ?? '');
  const network = String(usdtNetwork.draft ?? '');
  const rate = String(usdtRate.draft ?? '');
  const number = String(sawaNumber.draft ?? '');
  const inst = sawaInstructions.draft ?? { ar: '', en: '' };
  const dirty = usdtWallet.dirty || usdtNetwork.dirty || usdtRate.dirty || sawaNumber.dirty || sawaInstructions.dirty;

  return (
    <SettingsGroup
      title={t('قنوات دفع الاشتراكات', 'Subscription payment channels')}
      description={t('تُعرض هذه البيانات للأعضاء في صفحة الشراء. لا تُظهر قناة إلا بعد إدخال بياناتها الصحيحة.', 'Shown to members at checkout. A channel only appears once its details are filled in.')}
      dirty={dirty} pending={pending}
      onSave={() => commit([
        ['usdt_wallet_address', wallet.trim()], ['usdt_network', network.trim()], ['usdt_rate_note', rate.trim()],
        ['sawa_payment_number', number.trim()], ['sawa_payment_instructions', inst],
      ])}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t('عنوان محفظة USDT', 'USDT wallet address')} value={wallet} onChange={(v) => usdtWallet.setDraft(v)} dir="ltr" maxLength={120}
          placeholder="TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" hint={t('عنوان المحفظة الذي سينقل للعضو في صفحة الدفع.', 'The wallet address members copy at checkout.')} />
        <TextField label={t('شبكة USDT', 'USDT network')} value={network} onChange={(v) => usdtNetwork.setDraft(v)} dir="ltr" maxLength={40}
          placeholder="TRC-20" hint={t('مثال: TRC-20 أو ERC-20 — يجب أن يطابق شبكة محفظتك.', 'e.g. TRC-20 or ERC-20 — must match your wallet network.')} />
        <TextField label={t('ملاحظة السعر (اختياري)', 'Rate note (optional)')} value={rate} onChange={(v) => usdtRate.setDraft(v)} maxLength={120}
          hint={t('مثال: 1 USDT ≈ 3.75 ريال.', 'e.g. 1 USDT ≈ 3.75 SAR.')} />
        <TextField label={t('رقم سوا / حساب التحويل', 'Sawa number / account')} value={number} onChange={(v) => sawaNumber.setDraft(v)} dir="ltr" maxLength={60}
          placeholder="05XXXXXXXX" hint={t('الرقم الذي سيتحوّل إليه العضو.', 'The number members transfer to.')} />
      </div>
      <BilingualField label={t('تعليمات سوا', 'Sawa instructions')} ar={inst.ar} en={inst.en} rows={3} onChange={(v) => sawaInstructions.setDraft(v)} />
      <Notice tone={lang === 'ar' ? 'info' : 'info'}>
        {t('عند ترك القنتين فارغتين يرى العضو رسالة أن قنوات الدفع غير مفعّلة بعد.', 'If both channels stay empty, members see a message that payments are not enabled yet.')}
      </Notice>
    </SettingsGroup>
  );
}

export default function SettingsTab() {
  const { t } = useLang();
  return (
    <>
      <PageHeader eyebrow={t('النظام', 'System')} title={t('إعدادات النظام', 'System settings')}
        description={t('حالة الربط مع الخدمات الخارجية وإعدادات المدفوعات والتشغيل.', 'Integration status, payment configuration and operations.')} />
      <div className="grid gap-6 xl:grid-cols-2">
        <TelegramPanel />
        <MaintenancePanel />
      </div>
      <div className="mt-6 space-y-6">
        <IntegrationsGroup />
        <SubscriptionPaymentsGroup />
        <PaymentsGroup />
      </div>
    </>
  );
}
