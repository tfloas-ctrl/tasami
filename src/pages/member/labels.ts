import type { Bilingual, LedgerEntry } from '@/lib/types';

export const eventLabels: Record<LedgerEntry['event_type'], Bilingual> = {
  funding: { ar: 'تمويل', en: 'Funding' },
  activation: { ar: 'تفعيل', en: 'Activation' },
  package_change: { ar: 'تغيير الباقة', en: 'Package change' },
  profit: { ar: 'أرباح', en: 'Profit' },
  adjustment: { ar: 'تسوية', en: 'Adjustment' },
  deposit: { ar: 'إيداع', en: 'Deposit' },
  withdrawal: { ar: 'سحب', en: 'Withdrawal' },
  subscription: { ar: 'اشتراك', en: 'Subscription' },
};

export function eventLabel(type: string): Bilingual {
  return eventLabels[type as LedgerEntry['event_type']] ?? { ar: type, en: type };
}

export const withdrawalMethods: Bilingual[] = [
  { ar: 'تحويل بنكي', en: 'Bank transfer' },
  { ar: 'STC Pay', en: 'STC Pay' },
  { ar: 'USDT TRC20', en: 'USDT TRC20' },
];

export function subscriptionRef(id: string) {
  return `SUB-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export function signed(value: number, formatted: string) {
  return value > 0 ? `+${formatted}` : formatted;
}
