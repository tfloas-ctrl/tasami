import { useMemo, useState } from 'react';
import { ShieldCheck, Users } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatDate, formatMoney } from '@/lib/format';
import type { Profile } from '@/lib/types';
import { EmptyState, ErrorState, Spinner, StatusBadge } from '@/components/ui/Status';
import { must, useQuery } from '../shared/hooks';
import { DataList, FilterChips, PageHeader, SearchInput, type Column } from '../shared/ui';
import UserDetail from './UserDetail';

export default function UsersTab() {
  const { t, lang } = useLang();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const query = useQuery(
    async () => must(await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(1000)) as Profile[],
    [],
  );

  const rows = query.data ?? [];
  const counts = useMemo(() => {
    const result: Record<string, number> = { all: rows.length, pending: 0, active: 0, paused: 0, rejected: 0 };
    for (const row of rows) result[row.account_status] = (result[row.account_status] ?? 0) + 1;
    return result;
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status !== 'all' && row.account_status !== status) return false;
      if (!needle) return true;
      return [row.full_name, row.display_name, row.email, row.username, row.phone, row.country_code && row.phone ? `${row.country_code}${row.phone}` : null]
        .some((value) => value?.toLowerCase().includes(needle));
    });
  }, [rows, status, search]);

  const columns: Column<Profile>[] = [
    {
      key: 'name', header: t('العضو', 'Member'),
      cell: (row) => (
        <div className="flex items-center gap-3 text-start">
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-900/70 text-xs font-semibold text-indigo-200 md:flex">
            {(row.full_name || row.display_name || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-semibold text-snow">
              {row.full_name || row.display_name}
              {row.role === 'admin' && <ShieldCheck className="h-3.5 w-3.5 text-burgundy-300" aria-label="admin" />}
            </p>
            <p className="truncate text-xs text-silver-500" dir="ltr">{row.username ? `@${row.username}` : row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: t('البريد', 'Email'), cell: (row) => <span dir="ltr" className="text-xs">{row.email ?? '—'}</span>, className: 'hidden lg:table-cell' },
    { key: 'phone', header: t('الجوال', 'Phone'), cell: (row) => <span dir="ltr" className="text-xs">{row.phone ? `${row.country_code ?? ''} ${row.phone}` : '—'}</span> },
    { key: 'balance', header: t('الرصيد', 'Balance'), cell: (row) => <span className="font-display">{formatMoney(row.balance_sar, lang)}</span> },
    { key: 'status', header: t('الحالة', 'Status'), cell: (row) => <StatusBadge status={row.account_status} /> },
    { key: 'joined', header: t('التسجيل', 'Joined'), cell: (row) => <span className="text-xs text-silver-400">{formatDate(row.created_at, lang)}</span> },
  ];

  const chips = [
    { value: 'all', label: t('الكل', 'All'), count: counts.all },
    { value: 'pending', label: t('بانتظار الاعتماد', 'Pending'), count: counts.pending },
    { value: 'active', label: t('نشط', 'Active'), count: counts.active },
    { value: 'paused', label: t('موقوف', 'Suspended'), count: counts.paused },
    { value: 'rejected', label: t('مرفوض', 'Rejected'), count: counts.rejected },
  ];

  return (
    <>
      <PageHeader eyebrow={t('إدارة الأعضاء', 'User management')} title={t('الأعضاء', 'Members')}
        description={t('راجع طلبات التسجيل، واعتمد الحسابات أو أوقفها، وتابع سجل كل عضو.', 'Review registrations, approve or suspend accounts, and follow each member’s history.')} />

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips options={chips} value={status} onChange={setStatus} />
        <SearchInput value={search} onChange={setSearch} placeholder={t('ابحث بالاسم أو البريد أو اسم المستخدم أو الجوال', 'Search name, email, username or phone')} />
      </div>

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل الأعضاء.', 'Could not load members.')} onRetry={query.reload} />
      ) : !filtered.length ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title={t('لا يوجد أعضاء مطابقون', 'No matching members')} />
      ) : (
        <DataList rows={filtered} columns={columns} rowKey={(row) => row.id} onRowClick={(row) => setSelected(row.id)} />
      )}

      <UserDetail userId={selected} profile={rows.find((row) => row.id === selected) ?? null} onClose={() => setSelected(null)} onChanged={query.reload} />
    </>
  );
}
