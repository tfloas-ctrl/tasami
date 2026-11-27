import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/pages/auth/AuthLayout';

export default function LoginPage() {
  const { t } = useLang();
  const { navigate } = useRouter();
  const { session, profile, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (loading || !session || !profile || profile.id !== session.user.id) return;
    navigate(profile.account_status === 'active' ? '/dashboard' : '/account-status');
  }, [loading, session, profile, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    if (!email.trim() || !password) {
      setError(t('أدخل البريد الإلكتروني وكلمة المرور.', 'Enter your email and password.'));
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    busy.current = false;
    setSubmitting(false);
    if (authError) {
      setError(t('البريد أو كلمة المرور غير صحيحة', 'Incorrect email or password'));
      setPassword('');
    }
  };

  const redirecting = !!session && !error;

  return (
    <AuthLayout eyebrow={t('دخول الأعضاء', 'MEMBER ACCESS')} title={t('مرحباً بعودتك', 'Welcome back')}
      subtitle={t('سجّل دخولك إلى محطتك الخاصة في التسامي.', 'Sign in to your private TASAMI terminal.')}
      footer={<>{t('ليس لديك حساب؟', "Don't have an account?")} <Link to="/register" className="font-semibold text-burgundy-200 underline-offset-4 hover:text-snow hover:underline">{t('طلب عضوية', 'Request membership')}</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="login-email" className="label">{t('البريد الإلكتروني', 'Email')}</label>
          <input id="login-email" type="email" autoComplete="email" dir="ltr" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" required />
        </div>
        <div>
          <label htmlFor="login-password" className="label">{t('كلمة المرور', 'Password')}</label>
          <div className="relative">
            <input id="login-password" type={show ? 'text' : 'password'} autoComplete="current-password" dir="ltr" className="field pe-12" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 end-0 flex w-12 items-center justify-center text-silver-400 hover:text-snow"
              aria-label={show ? t('إخفاء كلمة المرور', 'Hide password') : t('إظهار كلمة المرور', 'Show password')} aria-pressed={show}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {error && <p className="rounded-xl border border-danger-500/25 bg-danger-900/30 px-4 py-3 text-sm text-danger-300" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={submitting || redirecting} icon={<LogIn className="h-4 w-4" />}>
          {t('تسجيل الدخول', 'Sign in')}
        </Button>
      </form>
    </AuthLayout>
  );
}
