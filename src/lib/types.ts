export type AccountStatus = 'pending' | 'active' | 'paused' | 'rejected';
export type SubscriptionStatus = 'none' | 'pending' | 'active' | 'expired';

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  display_name: string;
  username: string | null;
  phone: string | null;
  country_code: string | null;
  country: string | null;
  date_of_birth: string | null;
  role: 'member' | 'admin';
  account_status: AccountStatus;
  balance_sar: number;
  daily_profit_sar: number;
  active_package: string | null;
  plan_id: string | null;
  subscription_status: SubscriptionStatus;
  subscription_started_at: string | null;
  subscription_expires_at: string | null;
  activated_at: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  telegram_chat_id: string | null;
  telegram_username: string | null;
  created_at: string;
};

export type Plan = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  price: number | null;
  currency: string;
  duration_days: number;
  features_ar: string[];
  features_en: string[];
  limits_ar: string;
  limits_en: string;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
};

export type DepositStatus = 'pending' | 'info_requested' | 'approved' | 'rejected';
export type DepositRequest = {
  id: string;
  reference: string;
  user_id: string;
  amount: number;
  currency: string;
  method: string;
  payer_reference: string | null;
  proof_path: string | null;
  status: DepositStatus;
  admin_note: string | null;
  reviewed_via: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type WithdrawalStatus = 'pending' | 'under_review' | 'approved' | 'processing' | 'completed' | 'rejected';
export type WithdrawalRequest = {
  id: string;
  reference: string;
  user_id: string;
  amount: number;
  fee: number;
  currency: string;
  method: string;
  destination: string;
  notes: string | null;
  status: WithdrawalStatus;
  admin_note: string | null;
  reviewed_via: string | null;
  reviewed_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export type SubscriptionRequest = {
  id: string;
  user_id: string;
  plan_id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  charged_amount: number | null;
  payment_method: 'usdt' | 'sawa' | null;
  payment_reference: string | null;
  receipt_path: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type LedgerEntry = {
  id: string;
  user_id: string;
  amount_sar: number;
  balance_after_sar: number;
  event_type: 'funding' | 'activation' | 'package_change' | 'profit' | 'adjustment' | 'deposit' | 'withdrawal' | 'subscription';
  note: string | null;
  reference: string | null;
  created_at: string;
};

export type AppNotification = {
  id: string;
  user_id: string;
  type: string;
  title_ar: string;
  title_en: string;
  body_ar: string;
  body_en: string;
  read_at: string | null;
  created_at: string;
};

export type AdminAction = {
  id: string;
  actor_id: string | null;
  actor_label: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export type PerformanceRecord = {
  id: string;
  display_name: string;
  country: string;
  country_flag: string;
  plan_name: string;
  membership_duration: string;
  period_label: string;
  return_pct: number | null;
  series: number[];
  summary_ar: string;
  summary_en: string;
  is_verified: boolean;
  is_demo: boolean;
  is_published: boolean;
  sort_order: number;
};

export type Bilingual = { ar: string; en: string };

export type TimelineItem = { year: string; title_ar: string; title_en: string; body_ar: string; body_en: string };
export type FaqItem = { q_ar: string; q_en: string; a_ar: string; a_en: string };

export type SiteSettings = {
  founding_year: string;
  founding_verified: boolean;
  support_telegram_url: string;
  support_hours: Bilingual;
  support_24_7: boolean;
  withdrawal_min: number | null;
  withdrawal_fee: number | null;
  withdrawal_processing: Bilingual;
  deposit_methods: string[];
  deposit_instructions: Bilingual;
  usdt_wallet_address: string;
  usdt_network: string;
  usdt_rate_note: string;
  sawa_payment_number: string;
  sawa_payment_instructions: Bilingual;
  currency: string;
  maintenance_mode: boolean;
  market_data_source: string;
  hero: { headline_ar: string; headline_en: string; sub_ar: string; sub_en: string };
  about: { mission_ar: string; mission_en: string };
  timeline: TimelineItem[];
  faqs: FaqItem[];
  legal: Record<string, string>;
};
