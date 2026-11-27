import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { LangProvider, useLang } from '@/lib/i18n';
import { RouterProvider, useRouter } from '@/lib/router';
import { AuthProvider, useAuth } from '@/lib/auth';
import { SettingsProvider } from '@/lib/settings';
import { ToastProvider } from '@/components/ui/Toast';
import { Spinner } from '@/components/ui/Status';
import { SiteEffects } from '@/components/layout/SiteEffects';
import HomePage from '@/pages/HomePage';

const LegalPage = lazy(() => import('@/pages/LegalPage'));
const AcademyPage = lazy(() => import('@/pages/AcademyPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const AccountStatusPage = lazy(() => import('@/pages/auth/AccountStatusPage'));
const DashboardPage = lazy(() => import('@/pages/member/DashboardPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));

function Redirect({ to }: { to: string }) {
  const { navigate } = useRouter();
  useEffect(() => navigate(to), [navigate, to]);
  return null;
}

function RequireMember({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, profile, loading, isAdmin } = useAuth();
  const { t } = useLang();
  if (loading) return <Spinner label={t('جارٍ التحقق من الجلسة…', 'Checking your session…')} />;
  if (!session) return <Redirect to="/login" />;
  if (!profile || profile.account_status !== 'active') return <Redirect to="/account-status" />;
  if (admin && !isAdmin) return <Redirect to="/dashboard" />;
  return <>{children}</>;
}

function Routes() {
  const { path } = useRouter();
  const [, first, second] = path.split('/');

  let page: ReactNode;
  switch (first) {
    case '':
      page = <HomePage />;
      break;
    case 'legal':
      page = <LegalPage slug={second ?? 'terms'} />;
      break;
    case 'academy':
      page = <AcademyPage moduleKey={second} />;
      break;
    case 'login':
      page = <LoginPage />;
      break;
    case 'register':
      page = <RegisterPage />;
      break;
    case 'account-status':
      page = <AccountStatusPage />;
      break;
    case 'dashboard':
      page = (
        <RequireMember>
          <DashboardPage tab={second ?? 'overview'} />
        </RequireMember>
      );
      break;
    case 'admin':
      page = (
        <RequireMember admin>
          <AdminPage tab={second ?? 'overview'} />
        </RequireMember>
      );
      break;
    default:
      page = <Redirect to="/" />;
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-ink pt-40"><Spinner /></div>}>
      <div key={first} className="animate-fade-in">{page}</div>
    </Suspense>
  );
}

export default function App() {
  return (
    <LangProvider>
      <RouterProvider>
        <SettingsProvider>
          <AuthProvider>
            <ToastProvider>
              <SiteEffects />
              <Routes />
            </ToastProvider>
          </AuthProvider>
        </SettingsProvider>
      </RouterProvider>
    </LangProvider>
  );
}
