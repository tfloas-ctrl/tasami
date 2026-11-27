import type { Bilingual } from '@/lib/types';

const known: Array<[RegExp, Bilingual]> = [
  [/Insufficient balance/i, { ar: 'الرصيد المتاح غير كافٍ لهذه العملية.', en: 'Available balance is not sufficient for this action.' }],
  [/Below minimum withdrawal/i, { ar: 'المبلغ أقل من الحد الأدنى للسحب.', en: 'Amount is below the minimum withdrawal.' }],
  [/Open withdrawal exists/i, { ar: 'لديك طلب سحب مفتوح. انتظر حتى تتم معالجته.', en: 'You already have an open withdrawal. Please wait until it is processed.' }],
  [/Too many open deposits/i, { ar: 'لديك عدة طلبات إيداع مفتوحة. انتظر مراجعتها أولاً.', en: 'You have several open deposits. Please wait for them to be reviewed.' }],
  [/Open subscription request exists/i, { ar: 'لديك طلب اشتراك قيد المراجعة.', en: 'You already have a subscription request under review.' }],
  [/Account not approved/i, { ar: 'حسابك لم يُعتمد بعد.', en: 'Your account has not been approved yet.' }],
  [/Invalid amount/i, { ar: 'المبلغ غير صحيح.', en: 'Invalid amount.' }],
  [/Invalid destination/i, { ar: 'بيانات وجهة السحب غير مكتملة.', en: 'Withdrawal destination details are incomplete.' }],
  [/Invalid method/i, { ar: 'اختر طريقة صحيحة.', en: 'Choose a valid method.' }],
  [/Plan unavailable/i, { ar: 'هذه الباقة غير متاحة حالياً.', en: 'This plan is not currently available.' }],
  [/already processed|invalid state|Invalid status transition/i, { ar: 'تمت معالجة هذا الطلب مسبقاً أو أن حالته لا تسمح بهذا الإجراء.', en: 'This request was already processed or its status does not allow this action.' }],
  [/Not authorized/i, { ar: 'ليست لديك صلاحية لهذا الإجراء.', en: 'You are not authorized for this action.' }],
  [/Cannot change own/i, { ar: 'لا يمكنك تطبيق هذا الإجراء على حسابك.', en: 'You cannot apply this action to your own account.' }],
];

const fallback: Bilingual = { ar: 'تعذر إتمام العملية الآن. حاول مرة أخرى.', en: 'Could not complete the action. Please try again.' };

/** Maps a backend error to a safe, user-facing message. Never surfaces raw database text. */
export function friendlyError(error: unknown): Bilingual {
  const message = error && typeof error === 'object' && 'message' in error ? String((error as { message: unknown }).message) : '';
  console.error(error);
  for (const [pattern, text] of known) {
    if (pattern.test(message)) return text;
  }
  return fallback;
}
