import type { Lang } from '@/lib/i18n';

export function formatMoney(value: number | null | undefined, lang: Lang, currency = 'SAR') {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

export function formatNumber(value: number, lang: Lang, digits = 2) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-US', { maximumFractionDigits: digits }).format(value);
}

export function formatDate(value: string | null | undefined, lang: Lang, withTime = false) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}

type StatusMeta = { ar: string; en: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' };

export const statusMeta: Record<string, StatusMeta> = {
  pending: { ar: 'قيد الانتظار', en: 'Pending', tone: 'warning' },
  info_requested: { ar: 'مطلوب معلومات', en: 'Info requested', tone: 'info' },
  under_review: { ar: 'قيد المراجعة', en: 'Under review', tone: 'info' },
  approved: { ar: 'معتمد', en: 'Approved', tone: 'success' },
  processing: { ar: 'قيد التنفيذ', en: 'Processing', tone: 'info' },
  completed: { ar: 'مكتمل', en: 'Completed', tone: 'success' },
  rejected: { ar: 'مرفوض', en: 'Rejected', tone: 'danger' },
  active: { ar: 'نشط', en: 'Active', tone: 'success' },
  paused: { ar: 'موقوف', en: 'Suspended', tone: 'danger' },
  none: { ar: 'بدون', en: 'None', tone: 'neutral' },
  expired: { ar: 'منتهي', en: 'Expired', tone: 'neutral' },
};
