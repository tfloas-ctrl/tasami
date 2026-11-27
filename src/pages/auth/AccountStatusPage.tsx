import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Clock3, LogOut, MessageCircle, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useSettings } from '@/lib/settings';
import { formatDate } from '@/lib/format';
import { Button, buttonClass } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Status';
import { LogoMark } from '@/components/ui/Logo';
import { AuthLayout } from '@/pages/auth/AuthLayout';
import { countries } from '@/pages/auth/countries';

export default function AccountStatusPage() {
  const { t, lang } = useLang();
  const { navigate } = useRouter();
  const { session, profile, loading, refreshProfile, signOut } = useAuth();
  const { settings } = useSettings();
  const [refreshing, setRefreshing] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [slow, setSlow] = useState(false);
  const status = profile?.account_status;

  useEffect(() => {
    if (loading) return;
    if (!session) navigate('/login');
    else if (status === 'active') navigate('/dashboard');
  }, [loading, session, status, navigate]);

  useEffect(() => {
    if (status !== 'pending') return undefined;
    const timer = window.setInterval(() => {
      void refreshProfile().then(() => setCheckedAt(new Date()));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [status, refreshProfile]);

  useEffect(() => {
    if (profile) return undefined;
    const timer = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(timer);
  }, [profile]);

  const refresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setCheckedAt(new Date());
    setRefreshing(false);
  };

  const leave = async () => {
    await signOut();
    navigate('/login');
  };

  const support = settings.support_telegram_url;
  const supportLink = support ? (
    <a href={support} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
      <MessageCircle className="h-4 w-4" />{t('تواصل مع الدعم', 'Contact support')}
    </a>
  ) : null;
  const signOutButton = (
    <Button variant="ghost" onClick={() => void leave()} icon={<LogOut className="h-4 w-4" />}>{t('تسجيل الخروج', 'Sign out')}</Button>
  );

  if (!session || !profile || status === 'active') {
    if (session && !profile && slow && !loading) {
      return (
        <AuthLayout title={t('تعذر تحميل حالة الحساب', 'Could not load account status')}>
          <div className="flex flex-col gap-3">
            <Button onClick={() => void refresh()} loading={refreshing} icon={<RefreshCw className="h-4 w-4" />}>{t('إعادة المحاولة', 'Retry')}</Button>
            {signOutButton}
          </div>
        </AuthLayout>
      );
    }
    return <div className="min-h-screen bg-ink pt-40"><Spinner label={t('جارٍ التحقق من حالة الحساب…', 'Checking account status…')} /></div>;
  }

  if (status === 'rejected' || status === 'paused') {
    const rejected = status === 'rejected';
    return (
      <AuthLayout eyebrow={t('حالة الحساب', 'ACCOUNT STATUS')}
        title={rejected ? t('لم نتمكن من اعتماد طلبك', 'We could not approve your request') : t('الحساب موقوف مؤقتاً', 'Account temporarily suspended')}>
        <div className="flex items-start gap-4">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${rejected ? 'bg-burgundy-900/70 text-burgundy-200' : 'bg-danger-900/50 text-danger-300'}`}><Ban className="h-5 w-5" /></span>
          <p className="text-sm leading-7 text-silver-300">
            {rejected
              ? t('نشكرك على اهتمامك بالتسامي. بعد مراجعة طلبك، لم يتسنَّ لنا اعتماده في الوقت الحالي. يمكنك التواصل مع فريق الدعم للاستفسار.', 'Thank you for your interest in TASAMI. After reviewing your request, we were unable to approve it at this time. You may contact our support team with any questions.')
              : t('تم إيقاف الوصول إلى حسابك مؤقتاً. بياناتك وسجلاتك محفوظة. يرجى التواصل مع فريق الدعم لمعرفة التفاصيل.', 'Access to your account has been temporarily suspended. Your data and records are preserved. Please contact support for details.')}
          </p>
        </div>
        {profile.review_note && (
          <div className="mt-5 rounded-2xl border hairline bg-ink/40 p-4">
            <p className="text-xs font-semibold text-silver-400">{t('ملاحظة الفريق', 'Note from the team')}</p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-snow">{profile.review_note}</p>
          </div>
        )}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          {supportLink}
          {signOutButton}
        </div>
      </AuthLayout>
    );
  }

  const country = countries.find((c) => c.en === profile.country || c.code === profile.country);
  const summary: Array<[string, string]> = [
    [t('الاسم', 'Name'), profile.full_name || profile.display_name],
    [t('اسم المستخدم', 'Username'), profile.username ? `@${profile.username}` : '—'],
    [t('البريد الإلكتروني', 'Email'), profile.email || session.user.email || '—'],
    [t('الدولة', 'Country'), country ? `${country.flag} ${t(country.ar, country.en)}`.trim() : profile.country || '—'],
    [t('تاريخ التسجيل', 'Registered on'), formatDate(profile.created_at, lang)],
  ];
  const steps = [
    { icon: CheckCircle2, ar: 'تم استلام طلبك', en: 'Request received', done: true },
    { icon: ShieldCheck, ar: 'مراجعة الفريق للبيانات', en: 'Team reviews your details', done: false, current: true },
    { icon: UserCheck, ar: 'تفعيل الحساب وإشعارك', en: 'Account activated & you are notified', done: false },
  ];

  return (
    <AuthLayout wide eyebrow={t('حالة الحساب', 'ACCOUNT STATUS')} title={t('بانتظار الموافقة', 'Awaiting approval')}
      subtitle={t('يراجع فريق التسامي كل حساب يدوياً لضمان بيئة خاصة وآمنة لأعضائنا.', 'The TASAMI team reviews every account by hand to keep a private, secure environment for members.')}>
      <div className="relative mx-auto mb-8 flex h-40 w-40 items-center justify-center" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border border-burgundy-400/20 animate-pulse-ring" />
        <span className="absolute inset-4 rounded-full border border-dashed border-indigo-400/25 animate-spin-slow [animation-duration:18s]" />
        <span className="absolute inset-0 animate-spin-slow [animation-duration:10s]"><span className="absolute start-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-burgundy-300 shadow-glow-burgundy" /></span>
        <span className="absolute h-24 w-24 rounded-full bg-gradient-to-br from-burgundy-600/40 to-indigo-600/30 blur-2xl" />
        <LogoMark size={64} />
      </div>

      <ol className="space-y-3">
        {steps.map(({ icon: Icon, ar, en, done, current }) => (
          <li key={en} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${current ? 'border-indigo-400/30 bg-indigo-950/50 text-snow' : 'hairline text-silver-400'}`}>
            <Icon className={`h-4 w-4 shrink-0 ${done ? 'text-success-400' : current ? 'text-indigo-300' : 'text-silver-600'}`} />
            <span className="flex-1">{t(ar, en)}</span>
            {current && <Clock3 className="h-4 w-4 animate-pulse text-warning-300" />}
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-2xl border hairline bg-ink/40 px-4">
        <p className="pt-4 text-xs font-semibold text-silver-400">{t('البيانات المرسلة', 'Submitted details')}</p>
        {summary.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b hairline py-3 text-sm last:border-0">
            <span className="text-silver-500">{label}</span>
            <span className="truncate text-end text-snow" dir={label === t('البريد الإلكتروني', 'Email') || label === t('اسم المستخدم', 'Username') ? 'ltr' : undefined}>{value}</span>
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs leading-6 text-silver-500">
        {t('ستصلك رسالة فور اعتماد حسابك، وستُفتح لك لوحة العضو تلقائياً. نتحقق من الحالة كل 30 ثانية.', 'You will be notified as soon as your account is approved, and your member dashboard will open automatically. We check the status every 30 seconds.')}
        {checkedAt && <> {t('آخر تحقق:', 'Last checked:')} <span dir="ltr">{checkedAt.toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</span></>}
      </p>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button onClick={() => void refresh()} loading={refreshing} icon={<RefreshCw className="h-4 w-4" />} className="sm:flex-1">{t('تحديث الحالة', 'Refresh status')}</Button>
        {supportLink}
        {signOutButton}
      </div>
    </AuthLayout>
  );
}
