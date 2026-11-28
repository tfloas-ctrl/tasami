import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, MailCheck, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { notifyOwner } from '@/lib/notifyOwner';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/pages/auth/AuthLayout';
import { ageOn, countries, dialCodes, passwordChecks } from '@/pages/auth/countries';

type Form = { fullName: string; username: string; email: string; dial: string; phone: string; country: string; dob: string; password: string; confirm: string; agree: boolean };
type Field = keyof Form;

const step1: Field[] = ['fullName', 'username', 'email', 'phone', 'country', 'dob'];
const step2: Field[] = ['password', 'confirm', 'agree'];

export default function RegisterPage() {
  const { t, lang } = useLang();
  const { navigate } = useRouter();
  const [form, setForm] = useState<Form>({ fullName: '', username: '', email: '', dial: '+966', phone: '', country: 'SA', dob: '', password: '', confirm: '', agree: false });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [step, setStep] = useState<1 | 2>(1);
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const busy = useRef(false);

  const checks = passwordChecks(form.password);
  const strength = checks.filter((c) => c.ok).length;

  const errors = useMemo(() => {
    const e: Partial<Record<Field, string>> = {};
    const name = form.fullName.trim();
    if (name.length < 3 || name.length > 120 || !/\s/.test(name)) e.fullName = t('أدخل الاسم الكامل (الاسم الأول واسم العائلة).', 'Enter your full name (first and last).');
    if (!/^[a-z0-9_.]{3,30}$/.test(form.username)) e.username = t('3–30 حرفاً: أحرف إنجليزية صغيرة وأرقام و _ و . فقط.', '3–30 characters: lowercase letters, numbers, _ and . only.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = t('أدخل بريداً إلكترونياً صحيحاً.', 'Enter a valid email address.');
    if (!/^\d{6,14}$/.test(form.phone)) e.phone = t('أدخل رقم جوال صحيحاً (أرقام فقط).', 'Enter a valid mobile number (digits only).');
    if (!form.country) e.country = t('اختر الدولة.', 'Choose your country.');
    const age = form.dob ? ageOn(form.dob) : null;
    if (age === null) e.dob = t('أدخل تاريخ الميلاد.', 'Enter your date of birth.');
    else if (age < 18) e.dob = t('يجب أن يكون عمرك 18 عاماً أو أكثر.', 'You must be at least 18 years old.');
    else if (age > 110) e.dob = t('تاريخ الميلاد غير صحيح.', 'Invalid date of birth.');
    if (form.password.length < 8) e.password = t('كلمة المرور يجب ألا تقل عن 8 أحرف.', 'Password must be at least 8 characters.');
    else if (strength < 3) e.password = t('كلمة المرور ضعيفة. استوفِ ثلاثة شروط على الأقل.', 'Password is weak. Meet at least three criteria.');
    if (!form.confirm || form.confirm !== form.password) e.confirm = t('كلمتا المرور غير متطابقتين.', 'Passwords do not match.');
    if (!form.agree) e.agree = t('يجب الموافقة على الشروط والسياسات للمتابعة.', 'You must accept the terms and policies to continue.');
    return e;
  }, [form, strength, t]);

  const set = <K extends Field>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const blur = (key: Field) => () => setTouched((s) => ({ ...s, [key]: true }));
  const shown = (key: Field) => (touched[key] ? errors[key] : undefined);

  const next = (event: FormEvent) => {
    event.preventDefault();
    setTouched((s) => ({ ...s, ...Object.fromEntries(step1.map((k) => [k, true])) }));
    if (step1.some((k) => errors[k])) return;
    setStep(2);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched((s) => ({ ...s, ...Object.fromEntries(step2.map((k) => [k, true])) }));
    if (step1.some((k) => errors[k])) { setStep(1); return; }
    if (step2.some((k) => errors[k]) || busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    const country = countries.find((c) => c.code === form.country);
    if (!supabaseConfigured) {
      busy.current = false;
      setSubmitting(false);
      setFormError(t('خدمة التسجيل غير مهيأة حالياً. تواصل مع الدعم.', 'Registration service is not configured. Contact support.'));
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim().replace(/\s+/g, ' '),
          username: form.username,
          phone: form.phone,
          country_code: form.dial,
          country: country?.en ?? form.country,
          date_of_birth: form.dob,
        },
        emailRedirectTo: window.location.origin,
      },
    });
    busy.current = false;
    setSubmitting(false);
    if (error || !data.user) {
      const code = (error as { code?: string } | null)?.code ?? '';
      const status = (error as { status?: number } | null)?.status ?? 0;
      const raw = String(error?.message ?? '');
      console.error('signup failed', status, code, raw);
      let message: string;
      if (code === 'user_already_exists' || status === 422 || /already registered|already exists/i.test(raw)) {
        message = t('هذا البريد مسجّل لدينا مسبقاً — سجّل الدخول بحسابك أو استخدم بريداً آخر.', 'This email is already registered — sign in instead, or use another email.');
      } else if (/password/i.test(raw) && /weak|short|least/i.test(raw)) {
        message = t('كلمة المرور ضعيفة جداً وفق سياسة الأمان.', 'The password is too weak under the security policy.');
      } else if (/rate limit|too many/i.test(raw)) {
        message = t('محاولات كثيرة في وقت قصير. انتظر قليلاً ثم أعد المحاولة.', 'Too many attempts in a short time. Wait a moment and try again.');
      } else if (status >= 500 || /database|schema|trigger|column|profile/i.test(raw)) {
        message = t('حدث خطأ مؤقت في خدمة الحسابات. جرّب بعد قليل أو تواصل مع الدعم.', 'A temporary error occurred in the accounts service. Try again shortly or contact support.');
      } else if (status >= 400) {
        message = t('تعذر إنشاء الحساب. تحقق من البيانات وأعد المحاولة.', 'Could not create the account. Check your details and try again.');
      } else {
        message = t('تعذر إنشاء الحساب الآن. حاول مرة أخرى بعد قليل.', 'Could not create the account right now. Please try again shortly.');
      }
      setFormError(message);
      return;
    }
    if (data.session) {
      void notifyOwner('registration', data.user.id);
      navigate('/account-status');
    } else {
      setVerifyEmail(form.email.trim().toLowerCase());
    }
  };

  if (verifyEmail) {
    return (
      <AuthLayout eyebrow={t('خطوة أخيرة', 'ONE LAST STEP')} title={t('تحقق من بريدك الإلكتروني', 'Verify your email')}>
        <div className="text-center">
          <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-indigo-500/20 animate-pulse-ring" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-burgundy-700 to-indigo-700"><MailCheck className="h-7 w-7 text-snow" /></span>
          </div>
          <p className="text-sm leading-7 text-silver-300">{t('أرسلنا رابط تأكيد إلى', 'We sent a confirmation link to')}</p>
          <p className="mt-1 font-semibold text-snow" dir="ltr">{verifyEmail}</p>
          <p className="mt-4 text-sm leading-7 text-silver-400">{t('افتح الرابط لتفعيل بريدك، ثم سجّل دخولك. سيراجع فريق التسامي طلب عضويتك بعد ذلك.', 'Open the link to verify your email, then sign in. The TASAMI team will then review your membership request.')}</p>
          <Link to="/login" className="mt-7 inline-block text-sm font-semibold text-burgundy-200 hover:text-snow">{t('الانتقال إلى تسجيل الدخول', 'Go to sign in')}</Link>
        </div>
      </AuthLayout>
    );
  }

  const Next = lang === 'ar' ? ArrowLeft : ArrowRight;
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft;
  const meterColor = ['bg-danger-500', 'bg-danger-400', 'bg-warning-400', 'bg-indigo-400', 'bg-success-400'][strength];

  return (
    <AuthLayout wide eyebrow={t('طلب عضوية', 'MEMBERSHIP REQUEST')} title={t('إنشاء حساب في التسامي', 'Create your TASAMI account')}
      subtitle={t('تخضع جميع الحسابات لمراجعة الفريق قبل التفعيل.', 'All accounts are reviewed by our team before activation.')}
      footer={<>{t('لديك حساب؟', 'Already a member?')} <Link to="/login" className="font-semibold text-burgundy-200 hover:text-snow">{t('تسجيل الدخول', 'Sign in')}</Link></>}>
      <ol className="mb-7 grid grid-cols-2 gap-3" aria-label={t('خطوات التسجيل', 'Registration steps')}>
        {[t('الهوية', 'Identity'), t('الأمان', 'Security')].map((label, i) => {
          const active = step >= i + 1;
          return (
            <li key={label} aria-current={step === i + 1 ? 'step' : undefined}>
              <span className={`block h-1 rounded-full transition-colors duration-500 ${active ? 'bg-gradient-to-l from-burgundy-400 to-indigo-400' : 'bg-white/10'}`} />
              <span className={`mt-2 block text-xs ${active ? 'text-snow' : 'text-silver-500'}`}>{`0${i + 1}`} · {label}</span>
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <form onSubmit={next} noValidate className="grid gap-5 sm:grid-cols-2">
          <FieldBox id="r-name" label={t('الاسم الكامل', 'Full name')} error={shown('fullName')} className="sm:col-span-2">
            <input id="r-name" autoComplete="name" className="field" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} onBlur={blur('fullName')} aria-invalid={!!shown('fullName')} aria-describedby="r-name-err" />
          </FieldBox>
          <FieldBox id="r-user" label={t('اسم المستخدم', 'Username')} error={shown('username')}>
            <input id="r-user" autoComplete="username" dir="ltr" className="field" value={form.username} onChange={(e) => set('username', e.target.value.toLowerCase().replace(/\s/g, ''))} onBlur={blur('username')} aria-invalid={!!shown('username')} aria-describedby="r-user-err" placeholder="tasami.member" />
          </FieldBox>
          <FieldBox id="r-email" label={t('البريد الإلكتروني', 'Email')} error={shown('email')}>
            <input id="r-email" type="email" autoComplete="email" dir="ltr" className="field" value={form.email} onChange={(e) => set('email', e.target.value)} onBlur={blur('email')} aria-invalid={!!shown('email')} aria-describedby="r-email-err" />
          </FieldBox>
          <FieldBox id="r-phone" label={t('رقم الجوال', 'Mobile number')} error={shown('phone')} className="sm:col-span-2">
            <div className="flex gap-2" dir="ltr">
              <select aria-label={t('رمز الدولة', 'Country code')} className="field w-32 shrink-0 px-3" value={form.dial} onChange={(e) => set('dial', e.target.value)}>
                {dialCodes.map((c) => <option key={c.code} value={c.dial}>{`${c.flag} ${c.dial} ${c.code}`}</option>)}
              </select>
              <input id="r-phone" type="tel" inputMode="numeric" autoComplete="tel-national" className="field" value={form.phone} placeholder="5XXXXXXXX"
                onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').replace(/^0+/, ''))} onBlur={blur('phone')} aria-invalid={!!shown('phone')} aria-describedby="r-phone-err" />
            </div>
          </FieldBox>
          <FieldBox id="r-country" label={t('الدولة', 'Country')} error={shown('country')}>
            <select id="r-country" className="field" value={form.country} onChange={(e) => set('country', e.target.value)} onBlur={blur('country')}>
              <optgroup label={t('دول الخليج', 'Gulf countries')}>
                {countries.filter((c) => c.gulf).map((c) => <option key={c.code} value={c.code}>{`${c.flag} ${t(c.ar, c.en)}`}</option>)}
              </optgroup>
              <optgroup label={t('دول أخرى', 'Other countries')}>
                {countries.filter((c) => !c.gulf).map((c) => <option key={c.code} value={c.code}>{`${c.flag} ${t(c.ar, c.en)}`.trim()}</option>)}
              </optgroup>
            </select>
          </FieldBox>
          <FieldBox id="r-dob" label={t('تاريخ الميلاد', 'Date of birth')} error={shown('dob')}>
            <input id="r-dob" type="date" autoComplete="bday" dir="ltr" className="field" value={form.dob} max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => set('dob', e.target.value)} onBlur={blur('dob')} aria-invalid={!!shown('dob')} aria-describedby="r-dob-err" />
          </FieldBox>
          <Button type="submit" size="lg" className="sm:col-span-2" icon={<Next className="h-4 w-4" />}>{t('متابعة', 'Continue')}</Button>
        </form>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <FieldBox id="r-pass" label={t('كلمة المرور', 'Password')} error={shown('password')}>
            <div className="relative">
              <input id="r-pass" type={show ? 'text' : 'password'} autoComplete="new-password" dir="ltr" className="field pe-12" value={form.password}
                onChange={(e) => set('password', e.target.value)} onBlur={blur('password')} aria-invalid={!!shown('password')} aria-describedby="r-pass-err r-pass-meter" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="absolute inset-y-0 end-0 flex w-12 items-center justify-center text-silver-400 hover:text-snow"
                aria-label={show ? t('إخفاء كلمة المرور', 'Hide password') : t('إظهار كلمة المرور', 'Show password')}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FieldBox>
          <div id="r-pass-meter" aria-live="polite">
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 rounded-full transition-colors duration-300 ${i < strength ? meterColor : 'bg-white/10'}`} />)}
            </div>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {checks.map((c) => (
                <li key={c.en} className={`flex items-center gap-2 text-xs ${c.ok ? 'text-success-300' : 'text-silver-500'}`}>
                  {c.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}{t(c.ar, c.en)}
                </li>
              ))}
            </ul>
          </div>
          <FieldBox id="r-confirm" label={t('تأكيد كلمة المرور', 'Confirm password')} error={shown('confirm')}>
            <input id="r-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" dir="ltr" className="field" value={form.confirm}
              onChange={(e) => set('confirm', e.target.value)} onBlur={blur('confirm')} aria-invalid={!!shown('confirm')} aria-describedby="r-confirm-err" />
          </FieldBox>
          <div>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-7 text-silver-300">
              <input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-burgundy-500" checked={form.agree} onChange={(e) => { set('agree', e.target.checked); setTouched((s) => ({ ...s, agree: true })); }} aria-describedby="r-agree-err" />
              <span>
                {t('أوافق على ', 'I agree to the ')}
                <Link to="/legal/terms" className="text-burgundy-200 underline underline-offset-4 hover:text-snow">{t('الشروط والأحكام', 'Terms & Conditions')}</Link>{t('، و', ', ')}
                <Link to="/legal/privacy" className="text-burgundy-200 underline underline-offset-4 hover:text-snow">{t('سياسة الخصوصية', 'Privacy Policy')}</Link>{t('، و', ' and ')}
                <Link to="/legal/risk" className="text-burgundy-200 underline underline-offset-4 hover:text-snow">{t('إفصاح المخاطر', 'Risk Disclosure')}</Link>.
              </span>
            </label>
            {shown('agree') && <p id="r-agree-err" className="mt-1.5 text-xs text-danger-300">{shown('agree')}</p>}
          </div>
          {formError && (
        <div className="rounded-xl border border-danger-500/25 bg-danger-900/30 px-4 py-3 text-sm text-danger-300" role="alert">
          <p>{formError}</p>
          {/مسجّل لدينا مسبقاً|already registered/.test(formError) && (
            <button type="button" onClick={() => navigate('/login')} className="mt-2 text-xs font-semibold text-burgundy-200 underline underline-offset-4 hover:text-snow">
              {t('الانتقال إلى تسجيل الدخول', 'Go to sign in')}
            </button>
          )}
        </div>
      )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button type="button" variant="secondary" size="lg" onClick={() => setStep(1)} disabled={submitting} icon={<Back className="h-4 w-4" />} className="sm:flex-1">{t('رجوع', 'Back')}</Button>
            <Button type="submit" size="lg" loading={submitting} className="sm:flex-[2]">{t('إرسال طلب العضوية', 'Submit membership request')}</Button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

function FieldBox({ id, label, error, children, className = '' }: { id: string; label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p id={`${id}-err`} className="mt-1.5 text-xs text-danger-300" role="alert">{error}</p>}
    </div>
  );
}
