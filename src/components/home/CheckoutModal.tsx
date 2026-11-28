import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, FileUp, QrCode, ShieldCheck, Wallet, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notifyOwner } from '@/lib/notifyOwner';
import { formatMoney } from '@/lib/format';
import type { Plan } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { validateProof, uploadProof, PROOF_ACCEPT, MAX_PROOF_BYTES } from '@/pages/member/proof';

type Method = 'usdt' | 'sawa';

type FieldErrors = { reference?: boolean; file?: boolean };

export function CheckoutModal({ plan, userId, onClose }: { plan: Plan | null; userId: string | null; onClose: () => void }) {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement | null>(null);

  const [method, setMethod] = useState<Method>('usdt');
  const [reference, setReference] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!plan) {
      setMethod('usdt');
      setReference('');
      setFile(null);
      setSubmitting(false);
      setCopied(false);
      setErrors({});
    }
  }, [plan]);

  const usdtWallet = String(settings.usdt_wallet_address ?? '').trim();
  const usdtNetwork = String(settings.usdt_network ?? '').trim();
  const rateNote = String(settings.usdt_rate_note ?? '').trim();
  const sawaNumber = String(settings.sawa_payment_number ?? '').trim();
  const sawaInstructions = settings.sawa_payment_instructions ?? { ar: '', en: '' };
  const usdtReady = usdtWallet.length >= 8;
  const sawaReady = sawaNumber.length >= 3;

  useEffect(() => {
    if (plan && method === 'usdt' && !usdtReady && sawaReady) setMethod('sawa');
    else if (plan && method === 'sawa' && !sawaReady && usdtReady) setMethod('usdt');
  }, [plan, method, usdtReady, sawaReady]);

  const price = plan?.price ?? null;

  // QR code of the USDT wallet (payment URI when TRON, plain address otherwise).
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (method !== 'usdt' || !usdtReady) { setQrDataUrl(null); return; }
    const uri = usdtWallet.includes(':') ? usdtWallet : `tron:${usdtWallet}`;
    QRCode.toDataURL(uri, { margin: 1, width: 288 })
      .then((url) => { if (alive) setQrDataUrl(url); })
      .catch(() => { if (alive) setQrDataUrl(null); });
    return () => { alive = false; };
  }, [method, usdtReady, usdtWallet]);

  const copyWallet = async () => {
    try {
      await navigator.clipboard.writeText(usdtWallet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(t('تعذر النسخ. انسخ العنوان يدوياً.', 'Could not copy. Copy the address manually.'), 'error');
    }
  };

  const submit = async () => {
    if (!plan || !price) return;
    const next: FieldErrors = {};
    if (reference.trim().length < 10) next.reference = true;
    if (!file) next.file = true;
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    if (!userId) {
      setSubmitting(false);
      return;
    }
    let receiptPath: string | null = null;
    try {
      if (file) receiptPath = await uploadProof(userId, file);
      const { data, error } = await supabase.rpc('request_subscription', {
        p_plan_id: plan.id,
        p_payment_method: method,
        p_payment_reference: reference.trim(),
        p_receipt_path: receiptPath,
      });
      if (error) throw error;
      const id = (data as { id?: string } | null)?.id ?? (typeof data === 'string' ? data : null);
      if (id) void notifyOwner('subscription', id);
      toast(t('تم إرسال طلب الاشتراك. سيتم التفعيل بعد مراجعة الإدارة.', 'Subscription request sent. It will be activated after admin review.'), 'success');
      onClose();
    } catch (cause) {
      const message = friendlyError(cause);
      toast(t(message.ar, message.en), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const title = t('شراء الاشتراك', 'Purchase subscription');

  return (
    <Modal open={plan !== null} onClose={submitting ? () => undefined : onClose} title={title} wide>
      {plan && price !== null && price !== undefined && (
        <div className="space-y-6">
          <div className="rounded-2xl border hairline bg-ink/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-semibold text-snow">{lang === 'ar' ? plan.name_ar : plan.name_en}</p>
              <p className="font-display text-2xl text-metal">{formatMoney(price, lang, plan.currency || 'SAR')}</p>
            </div>
            <ul className="mt-3 space-y-1.5">
              {(lang === 'ar' ? plan.features_ar : plan.features_en).slice(0, 4).map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs leading-6 text-silver-300">
                  <Check className="mt-1 h-3 w-3 shrink-0 text-indigo-300" /> {f}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <span className="label">{t('طريقة الدفع', 'Payment method')}</span>
            <div className="grid gap-3 sm:grid-cols-2">
              {usdtReady && (
                <button type="button" onClick={() => setMethod('usdt')}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-start transition ${method === 'usdt' ? 'border-burgundy-300/50 bg-burgundy-900/30' : 'hairline bg-white/[0.02] hover:border-white/20'}`}>
                  <Wallet className={`h-5 w-5 ${method === 'usdt' ? 'text-burgundy-200' : 'text-silver-400'}`} />
                  <span>
                    <span className="block text-sm font-semibold text-snow">USDT</span>
                    <span className="block text-xs text-silver-400">{t('عملة رقمية — شبكة TRC-20', 'Crypto — TRC-20 network')}</span>
                  </span>
                </button>
              )}
              {sawaReady && (
                <button type="button" onClick={() => setMethod('sawa')}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-start transition ${method === 'sawa' ? 'border-burgundy-300/50 bg-burgundy-900/30' : 'hairline bg-white/[0.02] hover:border-white/20'}`}>
                  <Wallet className={`h-5 w-5 ${method === 'sawa' ? 'text-burgundy-200' : 'text-silver-400'}`} />
                  <span>
                    <span className="block text-sm font-semibold text-snow">{t('سوا', 'Sawa')}</span>
                    <span className="block text-xs text-silver-400">{t('تحويل مباشر', 'Direct transfer')}</span>
                  </span>
                </button>
              )}
            </div>
            {!usdtReady && !sawaReady && (
              <p className="rounded-xl border border-warning-500/25 bg-warning-900/40 px-4 py-3 text-xs leading-6 text-warning-300">
                {t('قنوات الدفع غير مفعّلة بعد. تواصل مع الإدارة لإتمام الاشتراك.', 'Payment channels are not enabled yet. Contact administration to subscribe.')}
              </p>
            )}
          </div>

          {method === 'usdt' && usdtReady && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-3 rounded-2xl border hairline bg-white/[0.02] p-4 sm:flex-row sm:items-stretch sm:p-5">
                <div className="rounded-xl bg-white p-2.5">
                  {qrDataUrl
                    ? <img src={qrDataUrl} alt="USDT wallet QR" className="h-36 w-36" />
                    : <div className="flex h-36 w-36 items-center justify-center"><QrCode className="h-10 w-10 animate-pulse text-silver-400" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="label">{t('عنوان المحفظة', 'Wallet address')}</span>
                  <p dir="ltr" className="break-all rounded-xl border hairline bg-white/[0.02] px-4 py-3 font-mono text-xs leading-6 text-silver-200">{usdtWallet}</p>
                  <Button className="mt-2" size="sm" variant="secondary" onClick={() => void copyWallet()} icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}>
                    {copied ? t('تم النسخ', 'Copied') : t('نسخ العنوان', 'Copy address')}
                  </Button>
                  <p className="mt-2 text-xs text-silver-500">{t('امسح الرمز من تطبيق محفظتك أو انسخ العنوان يدوياً.', 'Scan the code with your wallet app or copy the address.')}</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="label">{t('الشبكة', 'Network')}</span>
                  <p className="rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-sm text-silver-200">{usdtNetwork || t('حددها الإدارة من لوحة التحكم', 'Configured by administration')}</p>
                </div>
                <div>
                  <span className="label">{t('المبلغ المطلوب', 'Exact amount')}</span>
                  <p className="rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-sm text-silver-200">{formatMoney(price, lang, 'SAR')}{rateNote ? <span className="mt-1 block text-xs text-silver-500">{rateNote}</span> : null}</p>
                </div>
              </div>
            </div>
          )}

          {method === 'sawa' && sawaReady && (
            <div className="space-y-4">
              <div>
                <span className="label">{t('رقم / حساب التحويل', 'Payment number / account')}</span>
                <p dir="ltr" className="rounded-xl border hairline bg-white/[0.02] px-4 py-3 font-mono text-sm text-silver-200">{sawaNumber}</p>
              </div>
              {(lang === 'ar' ? sawaInstructions.ar : sawaInstructions.en) && (
                <p className="rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-sm leading-7 text-silver-300">{lang === 'ar' ? sawaInstructions.ar : sawaInstructions.en}</p>
              )}
            </div>
          )}

          {(method === 'usdt' && usdtReady) || (method === 'sawa' && sawaReady) ? (
            <>
              <div>
                <label htmlFor="checkout-reference" className="label">{t('مرجع الدفع / رقم التحويل', 'Payment reference / tx hash')}</label>
                <input id="checkout-reference" dir="ltr" className={`field font-mono text-xs ${errors.reference ? 'border-danger-500/50' : ''}`} value={reference} maxLength={200}
                  onChange={(e) => setReference(e.target.value)} placeholder={method === 'usdt' ? t('معرّف التحويل من شبكة USDT', 'Transaction hash from the USDT network') : t('رقم عملية التحويل', 'Transfer reference number')} />
                {errors.reference && <p className="mt-1.5 text-xs text-danger-300">{t('أدخل مرجعاً صحيحاً (10 أحرف على الأقل).', 'Enter a valid reference (at least 10 characters).')}</p>}
              </div>

              <div>
                <span className="label">{t('إيصال الدفع', 'Payment receipt')}</span>
                <input ref={fileInput} type="file" accept={PROOF_ACCEPT} className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <button type="button" onClick={() => fileInput.current?.click()}
                  className={`flex w-full items-center gap-3 rounded-2xl border border-dashed p-4 text-start transition ${errors.file ? 'border-danger-500/50' : 'hairline hover:border-white/20'}`}>
                  <FileUp className="h-5 w-5 text-indigo-300" />
                  <span className="flex-1">
                    <span className="block text-sm text-snow">{file ? file.name : t('ارفع صورة أو PDF للإيصال', 'Upload a receipt image or PDF')}</span>
                    <span className="block text-xs text-silver-500">{t('JPG / PNG / WEBP / PDF — حتى 5 ميغابايت', 'JPG / PNG / WEBP / PDF — up to 5 MB')}</span>
                  </span>
                  {file && <Check className="h-4 w-4 text-success-300" />}
                </button>
                {errors.file && <p className="mt-1.5 text-xs text-danger-300">{t('ارفع إيصال الدفع.', 'Attach the payment receipt.')}</p>}
              </div>

              <p className="flex items-start gap-2 rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-xs leading-6 text-silver-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                {t('يُراجع طلبك يدوياً من الإدارة. لا يتم تفعيل الاشتراك تلقائياً أبداً.', 'Your request is reviewed manually by the administration. The subscription is never auto-activated.')}
              </p>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button variant="ghost" onClick={onClose} disabled={submitting}><X className="h-4 w-4" />{t('إلغاء', 'Cancel')}</Button>
                <Button onClick={() => void submit()} loading={submitting}>
                  {t('إرسال طلب الاشتراك', 'Submit subscription request')}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
