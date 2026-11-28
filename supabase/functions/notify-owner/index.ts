// TASAMI Owner Control Center — Telegram bot backend.
// Single webhook for the TASAMI bot (Telegram allows one webhook per token):
//  - OWNER_CHAT_ID gets the interactive control center (menus, approvals...).
//  - OWNER_CHAT_ID and TELEGRAM_OPERATOR_CHAT_ID can run operator commands
//    (/balance, /add, /profit, /activate, /pause).
//  - Frontend posts { event, id } to push instant owner notifications.
// Secrets: TELEGRAM_BOT_TOKEN, OWNER_CHAT_ID, TELEGRAM_OPERATOR_CHAT_ID.

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type OwnerEvent = "registration" | "deposit" | "withdrawal" | "subscription";

type TelegramUpdate = {
  callback_query?: {
    id: string;
    data?: string;
    from?: { id: number };
    message?: { chat: { id: number }; message_id: number };
  };
  message?: {
    chat: { id: number };
    from?: { id: number; username?: string };
    text?: string;
  };
};

// Frontend calls supabase.functions.invoke('notify-owner', { body: { event, id } }).
type NotifyBody = { event?: OwnerEvent; id?: string };

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const OWNER_CHAT_ID = Deno.env.get("OWNER_CHAT_ID") ?? "";
const OPERATOR_CHAT_ID = Deno.env.get("TELEGRAM_OPERATOR_CHAT_ID") ?? "";

type Btn = { text: string; callback_data: string };
type Kb = { inline_keyboard: Btn[][] };

const PAGE_SIZE = 5;

async function tg(method: string, payload: Record<string, unknown>) {
  if (!BOT_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (method === "sendMessage" && json) {
      const ok = (json as { ok?: boolean }).ok === true;
      const desc = (json as { description?: string }).description ?? "";
      lastDelivery = { ok, description: desc };
    }
    return json;
  } catch (cause) {
    console.error(`telegram ${method} failed`, cause);
    return null;
  }
}

// Non-secret delivery diagnostics for the protected status endpoint.
let lastDelivery: { ok: boolean; description: string } | null = null;

// Telegram delivers button presses only to the single webhook registered for
// this bot token. Re-registering (idempotent) on every notification guarantees
// the webhook always points here, even if it was previously set elsewhere.
async function ensureWebhook() {
  if (!BOT_TOKEN || !OWNER_CHAT_ID) return;
  const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/notify-owner`;
  await tg("setWebhook", { url, allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
}

// ---------- formatting helpers ----------

const money = (n: number | null | undefined, currency: string | null = "SAR") =>
  n == null ? "—" : `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency ?? "SAR"}`;

const fmtDate = (s: string | null | undefined) => (s ? s.slice(0, 10) : "—");

const STATUS_AR: Record<string, string> = {
  pending: "قيد المراجعة",
  active: "نشط",
  paused: "موقوف",
  rejected: "مرفوض",
  approved: "معتمد",
  rejected_req: "مرفوض",
  info_requested: "مطلوب معلومات",
  under_review: "قيد المراجعة",
  processing: "قيد التنفيذ",
  completed: "مكتمل",
  none: "بلا اشتراك",
  expired: "منتهي",
  sent: "مرسل",
};

const st = (s: string | null | undefined) => STATUS_AR[s ?? ""] ?? s ?? "—";

function profileCard(p: ProfileFull): string {
  return [
    `👤 ${p.display_name}`,
    `🆔 ${p.id.slice(0, 8)}…`,
    `📧 ${p.email ?? "—"}`,
    `📛 ${p.username ?? "—"}`,
    `📱 ${p.phone ?? "—"}`,
    `🌍 ${p.country ?? "—"} ${p.country_code ?? ""}`.trim(),
    `🎂 ${p.date_of_birth ?? "—"}`,
    `📆 التسجيل: ${fmtDate(p.created_at)}`,
    `💠 الحالة: ${st(p.account_status)}`,
    `💳 الرصيد: ${money(p.balance_sar)}`,
    `⭐ الباقة: ${p.plan_name ?? "بدون"}`,
    `🔄 الاشتراك: ${st(p.subscription_status)}${p.subscription_expires_at ? ` (ينتهي ${fmtDate(p.subscription_expires_at)})` : ""}`,
  ].join("\n");
}

// ---------- data types ----------

type ProfileFull = {
  id: string;
  display_name: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  country: string | null;
  country_code: string | null;
  date_of_birth: string | null;
  balance_sar: number;
  account_status: string;
  role: string;
  subscription_status: string;
  subscription_expires_at: string | null;
  created_at: string;
  plan_name: string | null;
  telegram_chat_id: string | null;
};

type SubscriptionRow = {
  id: string;
  user_id: string;
  status: string;
  plan_id: string;
  payment_method: string | null;
  payment_reference: string | null;
  receipt_path: string | null;
  charged_amount: number | null;
  created_at: string;
  plans: { name_ar: string; name_en: string; price: number | null } | null;
};

const METHOD_AR: Record<string, string> = { usdt: "USDT (عملة رقمية)", sawa: "تحويل سوا" };

// Signed read link for a member-uploaded receipt (valid 60 min). The
// deposit-proofs bucket is private, so the raw path alone is useless.
async function receiptLink(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from("deposit-proofs").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

// ---------- data access ----------

async function loadProfile(id: string): Promise<ProfileFull | null> {
  const { data } = await supabase
    .from("profiles")
    .select(`id, display_name, email, username, phone, country, country_code, date_of_birth,
      balance_sar, account_status, role, subscription_status, subscription_expires_at, created_at,
      telegram_chat_id, plans(name_ar)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as ProfileFull & { plans: { name_ar: string } | null };
  return { ...row, plan_name: row.plans?.name_ar ?? null };
}

// ---------- subscriber performance & messaging ----------

type PendingAction = {
  kind: "fund" | "profit" | "extend" | "setperf";
  userId: string;
  amount?: number;
  days?: number;
  payload?: Record<string, number>;
  label: string;
};

// Owner-chat pending confirmations. Only the owner chat reaches these flows.
const pendingOwnerAction = new Map<string, PendingAction>();
const pendingOwnerReply = new Map<string, string>();

const PERF_FIELDS: Record<string, string> = {
  starting_balance: "الرصيد الابتدائي",
  profit_amount: "مبلغ الربح",
  profit_pct: "نسبة الربح %",
  loss_amount: "مبلغ الخسارة",
  performance_pct: "نسبة الأداء %",
  daily_pct: "الأداء اليومي %",
  weekly_pct: "الأداء الأسبوعي %",
  monthly_pct: "الأداء الشهري %",
  total_pct: "الأداء الكلي %",
};

async function loadPerf(userId: string) {
  const { data } = await supabase.from("member_performance").select("*").eq("user_id", userId).maybeSingle();
  return data as Record<string, number | string | null> | null;
}

function perfCard(p: Record<string, number | string | null> | null): string {
  if (!p) return "لا توجد بيانات أداء مدخلة بعد.\nأضِفها عبر /setperf";
  return [
    "📈 بيانات الأداء (مُدخلة من الإدارة — ليست نتائج موثقة)",
    `الرصيد الابتدائي: ${money(Number(p.starting_balance ?? 0))}`,
    `الأرباح: ${money(Number(p.profit_amount ?? 0))} (${Number(p.profit_pct ?? 0)}%)`,
    `الخسائر: ${money(Number(p.loss_amount ?? 0))}`,
    `الأداء: ${Number(p.performance_pct ?? 0)}% · يومي ${Number(p.daily_pct ?? 0)}% · أسبوعي ${Number(p.weekly_pct ?? 0)}% · شهري ${Number(p.monthly_pct ?? 0)}% · كلي ${Number(p.total_pct ?? 0)}%`,
    `آخر تحديث: ${fmtDate(String(p.updated_at ?? ""))}`,
  ].join("\n");
}

const confirmKb = (): Kb => ({ inline_keyboard: [[
  { text: "✅ تأكيد", callback_data: "confirmop_ok" },
  { text: "❌ إلغاء", callback_data: "confirmop_no" },
]] });

async function findMembers(query: string): Promise<ProfileFull[]> {
  const q = query.trim();
  if (!q) return [];
  const or = `username.ilike.%${q}%,display_name.ilike.%${q}%,email.ilike.%${q}%`;
  const { data } = await supabase.from("profiles").select("id").or(or).limit(PAGE_SIZE);
  const rows = (data ?? []) as { id: string }[];
  const out: ProfileFull[] = [];
  for (const row of rows) {
    const full = await loadProfile(row.id);
    if (full) out.push(full);
  }
  return out;
}

async function listMembers(page: number, filter?: string): Promise<ProfileFull[]> {
  let builder = supabase.from("profiles").select("id").order("created_at", { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (filter) builder = builder.eq("account_status", filter);
  const { data } = await builder;
  const rows = (data ?? []) as { id: string }[];
  const out: ProfileFull[] = [];
  for (const row of rows) {
    const full = await loadProfile(row.id);
    if (full) out.push(full);
  }
  return out;
}

function memberRow(p: ProfileFull): Btn[] {
  return [{ text: `👤 ${p.display_name}${p.email ? ` · ${p.email}` : ""}`, callback_data: `member_${p.id}` }];
}

function memberPager(prefix: string, page: number, list: ProfileFull[], label: string): Kb {
  const kb: Kb = { inline_keyboard: [...list.map(memberRow)] };
  kb.inline_keyboard.push([
    ...(page > 0 ? [{ text: "◀️", callback_data: `${prefix}_${page - 1}` }] : []),
    { text: `🔍 بحث`, callback_data: "search_ask" },
    ...(list.length === PAGE_SIZE ? [{ text: "▶️", callback_data: `${prefix}_${page + 1}` }] : []),
  ]);
  kb.inline_keyboard.push([{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]);
  return kb;
}

// ---------- screens ----------

function mainMenu(): Kb {
  return { inline_keyboard: [
    [{ text: "👥 إدارة الأعضاء", callback_data: "menu_members_0" }, { text: "⭐ إدارة الاشتراكات", callback_data: "menu_subs_0" }],
    [{ text: "📥 الطلبات المعلقة", callback_data: "menu_pending" }, { text: "💳 طلبات الدفع", callback_data: "pays_0" }],
    [{ text: "💰 إدارة الأداء", callback_data: "menu_perf_0" }, { text: "🔔 رسائل المشتركين", callback_data: "msgs_0" }],
    [{ text: "📊 إحصائيات المنصة", callback_data: "menu_stats" }, { text: "⚙️ إعدادات النظام", callback_data: "menu_settings" }],
    [{ text: "💳 إعدادات الدفع", callback_data: "pay_settings" }],
  ] };}

const MENU_TITLE = "👑 مركز تحكم TASAMI\nاختر قسماً:";

async function sendMenu(chatId: number | string) {
  await tg("sendMessage", { chat_id: chatId, text: MENU_TITLE, reply_markup: mainMenu() });
}

async function sendMembers(chatId: number | string, page: number, filter?: string) {
  const list = await listMembers(page, filter);
  const title = filter ? `👥 الأعضاء (${st(filter)}) — صفحة ${page + 1}` : `👥 جميع الأعضاء — صفحة ${page + 1}`;
  await tg("sendMessage", {
    chat_id: chatId,
    text: list.length ? title : `${title}\nلا يوجد أعضاء.`,
    reply_markup: memberPager(filter ? `members_f_${filter}` : "members", page, list, ""),
  });
}

async function sendSubscriptions(chatId: number | string, page: number) {
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, email, subscription_status, subscription_expires_at, plans(name_ar), balance_sar")
    .in("subscription_status", ["active", "pending", "expired"])
    .order("subscription_expires_at", { ascending: true })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const rows = (data ?? []) as (ProfileFull & { plans: { name_ar: string } | null })[];
  const kb: Kb = { inline_keyboard: rows.map((row) => [{
    text: `⭐ ${row.display_name} · ${row.plans?.name_ar ?? "—"} · ${st(row.subscription_status)}`,
    callback_data: `sub_${row.id}`,
  }]) };
  kb.inline_keyboard.push([
    ...(page > 0 ? [{ text: "◀️", callback_data: `menu_subs_${page - 1}` }] : []),
    ...(rows.length === PAGE_SIZE ? [{ text: "▶️", callback_data: `menu_subs_${page + 1}` }] : []),
  ]);
  kb.inline_keyboard.push([{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]);
  await tg("sendMessage", {
    chat_id: chatId,
    text: rows.length ? `⭐ الاشتراكات — صفحة ${page + 1}` : "⭐ لا توجد اشتراكات مسجلة.",
    reply_markup: kb,
  });
}

const PENDING_TABS: Array<{ key: string; label: string; table: string }> = [
  { key: "registrations", label: "🆕 تسجيلات جديدة", table: "profiles" },
  { key: "deposits", label: "💳 إيداعات", table: "deposit_requests" },
  { key: "withdrawals", label: "🏧 سحوبات", table: "withdrawal_requests" },
  { key: "subs", label: "⭐ اشتراكات", table: "subscription_requests" },
];

async function sendPending(chatId: number | string) {
  const counts: string[] = [];
  const kb: Kb = { inline_keyboard: [] };
  for (const tab of PENDING_TABS) {
    const query =
      tab.table === "profiles"
        ? supabase.from(tab.table).select("id", { count: "exact", head: true }).eq("account_status", "pending")
        : supabase.from(tab.table).select("id", { count: "exact", head: true }).eq("status", "pending");
    const { count } = await query;
    counts.push(`${tab.label}: ${count ?? 0}`);
    kb.inline_keyboard.push([{ text: tab.label, callback_data: `pending_${tab.key}_0` }]);
  }
  kb.inline_keyboard.push([{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]);
  await tg("sendMessage", { chat_id: chatId, text: `📥 الطلبات المعلقة\n${counts.join("\n")}`, reply_markup: kb });
}

async function sendPendingList(chatId: number | string, kind: string, page: number) {
  const tab = PENDING_TABS.find((entry) => entry.key === kind);
  if (!tab) return;
  const isProfiles = tab.table === "profiles";
  const { data } = await supabase
    .from(tab.table)
    .select(isProfiles ? "id, display_name, email, created_at" : "id, user_id, reference, amount, created_at, profiles(display_name, email)")
    .eq(isProfiles ? "account_status" : "status", "pending")
    .order("created_at", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const rows = data ?? [];
  const kb: Kb = { inline_keyboard: [] };
  for (const row of rows as Record<string, unknown>[]) {
    const id = String(row.id);
    const who = isProfiles
      ? `${row.display_name} (${row.email ?? "—"})`
      : `${(row.profiles as { display_name: string } | null)?.display_name ?? "—"} · ${money(row.amount as number)}`;
    kb.inline_keyboard.push([{ text: `${who}`, callback_data: `view_${kind}_${id}` }]);
  }
  kb.inline_keyboard.push([
    ...(page > 0 ? [{ text: "◀️", callback_data: `pending_${kind}_${page - 1}` }] : []),
    ...(rows.length === PAGE_SIZE ? [{ text: "▶️", callback_data: `pending_${kind}_${page + 1}` }] : []),
  ]);
  kb.inline_keyboard.push([{ text: "🔙 الطلبات المعلقة", callback_data: "menu_pending" }]);
  await tg("sendMessage", { chat_id: chatId, text: `${tab.label} — صفحة ${page + 1}`, reply_markup: kb });
}

async function sendRequestDetail(chatId: number | string, kind: string, id: string) {
  let text = `📋 التفاصيل\n🆔 ${id.slice(0, 8)}…`;
  if (kind === "registrations") {
    const profile = await loadProfile(id);
    if (profile) text = profileCard(profile);
  } else {
    const table = kind === "deposits" ? "deposit_requests" : kind === "withdrawals" ? "withdrawal_requests" : "subscription_requests";
    const { data } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    const row = data as Record<string, unknown> | null;
    if (row) {
      const profile = await loadProfile(String(row.user_id));
      text = [
        kind === "deposits" ? "💳 إيداع" : kind === "withdrawals" ? "🏧 سحب" : "⭐ اشتراك",
        profile ? `👤 ${profile.display_name} (${profile.email ?? "—"})` : "",
        `المرجع: ${row.reference ?? "—"}`,
        `المبلغ: ${money(row.amount as number)}`,
        `الحالة: ${st(String(row.status))}`,
        `التاريخ: ${fmtDate(String(row.created_at))}`,
      ].filter(Boolean).join("\n");
    }
  }
  const approveVerb = "approve";
  const rejectVerb = "reject";
  const kb: Kb = { inline_keyboard: [[
    { text: "✅ موافقة", callback_data: `confirm_${approveVerb}_${id}` },
    { text: "❌ رفض", callback_data: `confirm_${rejectVerb}_${id}` },
  ], [{ text: "🔙 رجوع", callback_data: `pending_${kind}_0` }]] };
  await tg("sendMessage", { chat_id: chatId, text, reply_markup: kb });
}

async function sendMember(chatId: number | string, id: string) {
  const profile = await loadProfile(id);
  if (!profile) {
    await tg("sendMessage", { chat_id: chatId, text: "العضو غير موجود." });
    return;
  }
  const s = profile.account_status;
  const kb: Kb = { inline_keyboard: [] };
  const row: Btn[] = [];
  if (s === "pending" || s === "rejected") row.push({ text: "✅ تفعيل", callback_data: `confirm_act_approve_${id}` });
  if (s === "active") row.push({ text: "⏸ إيقاف", callback_data: `confirm_act_suspend_${id}` });
  if (s === "paused") row.push({ text: "▶️ إعادة تفعيل", callback_data: `confirm_act_reactivate_${id}` });
  if (row.length) kb.inline_keyboard.push(row);
  kb.inline_keyboard.push([{ text: "⭐ تغيير الباقة", callback_data: `plan_pick_${id}` }]);
  kb.inline_keyboard.push([{ text: "📅 تمديد الاشتراك", callback_data: `extend_ask_${id}` }]);
  const subButtons: Btn[] = [];
  if (profile.subscription_status === "active") subButtons.push({ text: "⛔ إلغاء الاشتراك", callback_data: `confirmop_subcancel_${id}` });
  if (profile.subscription_status === "none" || profile.subscription_status === "expired") subButtons.push({ text: "▶️ إعادة تفعيل الاشتراك", callback_data: `confirmop_subreact_${id}` });
  if (subButtons.length) kb.inline_keyboard.push(subButtons);
  kb.inline_keyboard.push([
    { text: "📈 الأداء الفردي", callback_data: `myperf_${id}` },
    { text: "📊 الرصيد", callback_data: `balance_${id}` },
  ]);
  kb.inline_keyboard.push([{ text: "↩️ مراسلة العضو", callback_data: `reply_${id}` }]);
  kb.inline_keyboard.push([{ text: "🔙 رجوع", callback_data: "menu_members_0" }]);
  await tg("sendMessage", { chat_id: chatId, text: profileCard(profile), reply_markup: kb });
}

async function sendPlanPick(chatId: number | string, userId: string) {
  const { data } = await supabase.from("plans").select("id, name_ar").eq("is_active", true).order("sort_order");
  const kb: Kb = { inline_keyboard: ((data ?? []) as { id: string; name_ar: string }[]).map((plan) => [
    { text: plan.name_ar, callback_data: `confirm_plan_${plan.id}_${userId}` },
  ]) };
  kb.inline_keyboard.push([{ text: "🔙 رجوع", callback_data: `member_${userId}` }]);
  await tg("sendMessage", { chat_id: chatId, text: "⭐ اختر الباقة الجديدة:", reply_markup: kb });
}

async function sendStats(chatId: number | string) {
  const count = async (table: string, column: string, value: string) => {
    const { count: n } = await supabase.from(table).select("id", { count: "exact", head: true }).eq(column, value);
    return n ?? 0;
  };
  const { count: totalUsers } = await supabase.from("profiles").select("id", { count: "exact", head: true });
  const pending = await count("profiles", "account_status", "pending");
  const active = await count("profiles", "account_status", "active");
  const paused = await count("profiles", "account_status", "paused");
  const subActive = await count("profiles", "subscription_status", "active");
  const subExpired = await count("profiles", "subscription_status", "expired");
  const { data: planDist } = await supabase.from("plans").select("name_ar, profiles(count)");
  const { data: recent } = await supabase.from("profiles").select("display_name, created_at").order("created_at", { ascending: false }).limit(5);
  const lines = [
    "📊 إحصائيات المنصة",
    "",
    `👥 إجمالي المستخدمين: ${totalUsers ?? 0}`,
    `🟡 قيد المراجعة: ${pending}`,
    `🟢 أعضاء معتمدون: ${active}`,
    `🔴 موقوفون: ${paused}`,
    `⭐ اشتراكات نشطة: ${subActive}`,
    `⌛ اشتراكات منتهية: ${subExpired}`,
    "",
    "توزيع الباقات:",
    ...((planDist ?? []) as { name_ar: string; profiles: { count: number }[] }[]).map((p) => `  ${p.name_ar}: ${p.profiles?.[0]?.count ?? 0}`),
    "",
    "آخر التسجيلات:",
    ...((recent ?? []) as { display_name: string; created_at: string }[]).map((r) => `  ${fmtDate(r.created_at)} — ${r.display_name}`),
  ];
  await tg("sendMessage", { chat_id: chatId, text: lines.join("\n"), reply_markup: { inline_keyboard: [[{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] } });
}

async function sendBalance(chatId: number | string, userId: string) {
  const profile = await loadProfile(userId);
  if (!profile) return;
  const { data: ledger } = await supabase.from("account_ledger").select("amount_sar, event_type, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(8);
  const rows = (ledger ?? []) as { amount_sar: number; event_type: string; created_at: string }[];
  const text = [
    `📊 رصيد ${profile.display_name}`,
    `الرصيد الحالي: ${money(profile.balance_sar)}`,
    "",
    rows.length ? "آخر الحركات:" : "لا توجد حركات مسجلة.",
    ...rows.map((r) => `  ${fmtDate(r.created_at)} · ${r.event_type} · ${money(r.amount_sar)}`),
  ].join("\n");
  await tg("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [[{ text: "🔙 رجوع", callback_data: `member_${userId}` }]] } });
}

async function sendSettings(chatId: number | string) {
  const { data } = await supabase.from("site_settings").select("value").eq("key", "maintenance_mode").maybeSingle();
  const on = (data as { value: boolean } | null)?.value === true;
  await tg("sendMessage", {
    chat_id: chatId,
    text: `⚙️ إعدادات النظام\n\nوضع الصيانة: ${on ? "🟠 مفعّل" : "🟢 متوقف"}\nاعتماد الحسابات يدوياً: مفعّل دائماً (مدمج في النظام)\nالإعدادات التفصيلية متاحة من لوحة تحكم الموقع.`,
    reply_markup: { inline_keyboard: [[
      { text: on ? "إيقاف وضع الصيانة" : "تفعيل وضع الصيانة", callback_data: `confirm_toggle_maintenance_${on ? "off" : "on"}` },
    ], [{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] },
  });
}

// ---------- performance ----------

async function sendPerfMembers(chatId: number | string, page: number) {
  const list = await listMembers(page);
  await tg("sendMessage", {
    chat_id: chatId,
    text: "💰 اختر عضواً لإدارة أدائه:",
    reply_markup: { inline_keyboard: [...list.map((p) => [{ text: `👤 ${p.display_name}`, callback_data: `perf_member_${p.id}` }]),
      ...(list.length === PAGE_SIZE ? [[{ text: "▶️", callback_data: `menu_perf_${page + 1}` }]] : []),
      [{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] },
  });
}

// ---------- owner screens: perf, inbox, payment settings ----------

async function sendPerfDetail(chatId: number | string, userId: string) {
  const profile = await loadProfile(userId);
  const perf = await loadPerf(userId);
  const { data: hist } = await supabase.from("member_performance_history").select("snapshot, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5);
  const rows = (hist ?? []) as { snapshot: Record<string, unknown>; created_at: string }[];
  const text = [
    profile ? `📈 أداء ${profile.display_name}` : "📈 الأداء",
    perfCard(perf),
    rows.length ? "\nآخر التحديثات:" : "",
    ...rows.map((r) => `  ${fmtDate(r.created_at)} · ربح ${money(Number(r.snapshot.profit_amount ?? 0))} · أداء ${Number(r.snapshot.performance_pct ?? 0)}%`),
  ].filter(Boolean).join("\n");
  await tg("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [
    [{ text: "✏️ تعليمات التحديث", callback_data: `perf_help_${userId}` }],
    [{ text: "🔙 رجوع", callback_data: `member_${userId}` }],
  ] } });
}

async function sendInbox(chatId: number | string, page: number) {
  const { data } = await supabase
    .from("member_messages")
    .select("id, user_id, body, created_at, profiles(display_name, email)")
    .eq("direction", "in")
    .order("created_at", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const rows = (data ?? []) as { id: string; user_id: string; body: string; created_at: string; profiles: { display_name: string; email: string | null } | null }[];
  const kb: Kb = { inline_keyboard: [] };
  for (const row of rows) {
    const who = row.profiles?.display_name ?? "—";
    kb.inline_keyboard.push([{ text: `📨 ${who}: ${row.body.slice(0, 40)}`, callback_data: `msgview_${row.id}` }]);
  }
  kb.inline_keyboard.push([
    ...(page > 0 ? [{ text: "◀️", callback_data: "msgs_" + (page - 1) }] : []),
    ...(rows.length === PAGE_SIZE ? [{ text: "▶️", callback_data: "msgs_" + (page + 1) }] : []),
  ]);
  kb.inline_keyboard.push([{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]);
  await tg("sendMessage", { chat_id: chatId, text: rows.length ? "🔔 رسائل المشتركين" : "🔔 لا توجد رسائل من المشتركين.", reply_markup: kb });
}

async function sendMsgView(chatId: number | string, msgId: string) {
  const { data } = await supabase.from("member_messages").select("id, user_id, body, created_at, profiles(display_name, email)").eq("id", msgId).maybeSingle();
  const row = data as { id: string; user_id: string; body: string; created_at: string; profiles: { display_name: string; email: string | null } | null } | null;
  if (!row) {
    await tg("sendMessage", { chat_id: chatId, text: "الرسالة غير موجودة." });
    return;
  }
  await tg("sendMessage", {
    chat_id: chatId,
    text: `📨 رسالة من ${row.profiles?.display_name ?? "—"} (${row.profiles?.email ?? "—"})\n🗓 ${fmtDate(row.created_at)}\n\n${row.body}`,
    reply_markup: { inline_keyboard: [[
      { text: "↩️ رد", callback_data: `reply_${row.user_id}` },
      { text: "👤 العضو", callback_data: `member_${row.user_id}` },
    ], [{ text: "🔙 الرسائل", callback_data: "msgs_0" }]] },
  });
}

async function sendPaySettings(chatId: number | string) {
  const keys = ["usdt_wallet_address", "usdt_network", "usdt_rate_note", "sawa_payment_number"];
  const values: string[] = [];
  for (const key of keys) {
    const { data } = await supabase.from("site_settings").select("value").eq("key", key).maybeSingle();
    const raw = (data as { value: unknown } | null)?.value;
    const v = typeof raw === "string" ? raw : raw == null ? "" : JSON.stringify(raw);
    values.push(`${key}: ${v.trim() ? v.trim() : "— غير معين —"}`);
  }
  await tg("sendMessage", {
    chat_id: chatId,
    text: `⚙️ إعدادات الدفع\n\n${values.join("\n")}\n\nلتغيير القيم: لوحة تحكم الموقع ← إعدادات النظام ← قنوات دفع الاشتراكات.`,
    reply_markup: { inline_keyboard: [[{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] },
  });
}

// ---------- subscription & performance admin actions ----------

async function applySubscriptionAdmin(userId: string, action: string, planId?: string, days?: number, expiresAt?: string): Promise<string> {
  const { data, error } = await supabase.rpc("admin_manage_subscription", {
    p_user_id: userId,
    p_action: action,
    p_plan_id: planId ?? null,
    p_days: days ?? null,
    p_expires_at: expiresAt ?? null,
  });
  if (error) return `⚠️ فشل: ${error.message}`;
  const profile = await loadProfile(userId);
  return `✅ تم بنجاح (${action})\nالعضو: ${profile?.display_name ?? "—"}\nالحالة: ${st(profile?.subscription_status)}\nينتهي: ${String(data ?? "—")}`;
}

async function applyOwnerReply(userId: string, body: string): Promise<string> {
  const { error } = await supabase.rpc("admin_send_member_message", { p_user_id: userId, p_body: body.slice(0, 4000) });
  if (error) return `⚠️ فشل حفظ الرد: ${error.message}`;
  const profile = await loadProfile(userId);
  if (!profile?.telegram_chat_id) {
    return "⚠️ حُفظ الرد وسيظهر للعضو داخل الموقع، لكن العضو لم يربط حسابه بتيليجرام بعد.";
  }
  const sent = await tg("sendMessage", { chat_id: profile.telegram_chat_id, text: `📩 رسالة من إدارة التسامي:\n\n${body.slice(0, 4000)}` });
  const ok = Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
  return ok ? "✅ وصل الرد إلى المشترك عبر تيليجرام" : "⚠️ حُفظ الرد وسيظهر للعضو داخل الموقع، لكن تعذر إيصاله عبر تيليجرام.";
}

async function runPendingAction(act: PendingAction): Promise<string> {
  if (act.kind === "fund") return operatorApply(act.userId, act.amount ?? 0, "funding");
  if (act.kind === "profit") return operatorApply(act.userId, act.amount ?? 0, "profit");
  if (act.kind === "extend") return applySubscriptionAdmin(act.userId, "extend", undefined, act.days);
  if (act.kind === "setperf") {
    const { error } = await supabase.rpc("admin_update_performance", { p_user_id: act.userId, p_data: act.payload ?? {}, p_note: "عبر تيليجرام" });
    if (error) return `⚠️ فشل: ${error.message}`;
    const perf = await loadPerf(act.userId);
    return `✅ تم تحديث الأداء\n${perfCard(perf)}`;
  }
  return "⚠️ إجراء غير معروف";
}

// ---------- subscriber side ----------

async function handleLinkCode(msg: NonNullable<TelegramUpdate["message"]>, code: string) {
  const { data: row } = await supabase.from("telegram_link_codes")
    .select("id, user_id, expires_at, used_at")
    .eq("code", code.trim().toUpperCase())
    .maybeSingle();
  const link = row as { id: string; user_id: string; expires_at: string; used_at: string | null } | null;
  if (!link || link.used_at || new Date(link.expires_at).getTime() < Date.now()) {
    await tg("sendMessage", { chat_id: msg.chat.id, text: "⚠️ الرمز غير صالح أو منتهي. أنشئ رمزاً جديداً من لوحة العضو في الموقع." });
    return;
  }
  await supabase.from("telegram_link_codes").update({ used_at: new Date().toISOString() }).eq("id", link.id);
  await supabase.from("profiles").update({ telegram_chat_id: String(msg.chat.id), telegram_username: msg.from?.username ?? null }).eq("id", link.user_id);
  await tg("sendMessage", { chat_id: msg.chat.id, text: "✅ تم ربط حسابك بالبوت بنجاح.\nيمكنك الآن إرسال رسائلك للإدارة هنا، وستصلك ردود الإدارة على هذه المحادثة." });
}

async function handleMemberMessage(msg: NonNullable<TelegramUpdate["message"]>) {
  const text = msg.text?.trim() ?? "";
  if (text.toLowerCase().startsWith("/link ")) {
    await handleLinkCode(msg, text.slice(6));
    return;
  }
  if (!text) return;
  const { data } = await supabase.from("profiles")
    .select("id, display_name, email, account_status, active_package")
    .eq("telegram_chat_id", String(msg.chat.id))
    .maybeSingle();
  const member = data as { id: string; display_name: string; email: string | null; account_status: string; active_package: string | null } | null;
  // Silent for unlinked / non-active accounts: no bot features leak.
  if (!member || member.account_status !== "active") return;
  const { error } = await supabase.from("member_messages").insert({ user_id: member.id, direction: "in", body: text.slice(0, 4000) });
  if (error) return;
  await tg("sendMessage", { chat_id: msg.chat.id, text: "📨 وصلت رسالتك إلى الإدارة. سيصلك الرد على هذه المحادثة." });
  await tg("sendMessage", {
    chat_id: OWNER_CHAT_ID,
    text: [
      "📨 رسالة من مشترك",
      `👤 ${member.display_name} (${member.email ?? "—"})`,
      `🆔 ${member.id.slice(0, 8)}…`,
      `⭐ الباقة: ${member.active_package ?? "—"}`,
      `💠 الحالة: ${st(member.account_status)}`,
      `🗓 ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
      "",
      text.slice(0, 3500),
    ].join("\n"),
    reply_markup: { inline_keyboard: [[
      { text: "↩️ رد", callback_data: `reply_${member.id}` },
      { text: "👤 العضو", callback_data: `member_${member.id}` },
    ]] },
  });
}

// ---------- actions ----------

async function applyReview(verb: string, id: string): Promise<string> {
  const note = "عبر مركز التحكم (تيليجرام)";
  if (!["approve", "reject", "suspend", "reactivate", "request_info"].includes(verb)) {
    return "⚠️ إجراء غير معروف";
  }
  const { error } = await supabase.rpc("admin_review_request", { p_request_id: id, p_action: verb, p_note: note });
  if (error) {
    const already = /already|invalid state/i.test(error.message);
    return already ? "ℹ️ تمت معالجة هذا الطلب مسبقاً" : `⚠️ فشل: ${error.message}`;
  }
  return verb === "approve" || verb === "reactivate" ? "✅ تمت الموافقة بنجاح" : "❌ تم الرفض بنجاح";
}

async function setPlan(userId: string, planId: string): Promise<string> {
  return applySubscriptionAdmin(userId, "assign", planId);
}

async function toggleMaintenance(target: string): Promise<string> {
  const value = target === "on";
  const { error } = await supabase.from("site_settings").upsert({ key: "maintenance_mode", value, updated_at: new Date().toISOString() });
  if (error) return "⚠️ فشل تحديث الإعداد";
  await supabase.from("admin_actions").insert({
    actor_label: "telegram",
    action: "tg_maintenance_toggle",
    target_type: "setting",
    target_id: null,
    details: { maintenance_mode: value },
  });
  return `✅ وضع الصيانة ${value ? "مفعّل" : "متوقف"}`;
}

// ---------- operator commands (shared with the operator chat) ----------

function parseAmount(raw: string): number {
  if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) return Number.NaN;
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > 1000000) return Number.NaN;
  return Math.round(value * 100) / 100;
}

async function operatorApply(
  userId: string,
  amountSar: number,
  eventType: "funding" | "activation" | "package_change" | "profit" | "adjustment",
  accountStatus?: string,
  activePackage?: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("operator_account_change", {
    p_user_id: userId,
    p_amount_sar: amountSar,
    p_event_type: eventType,
    p_note: `${eventType} via Telegram`,
    p_account_status: accountStatus ?? null,
    p_active_package: activePackage ?? null,
  });
  if (error) return `⚠️ فشل: ${error.message}`;
  const rows = (data ?? []) as { balance_sar: number; account_status: string }[];
  return rows[0] ? `✅ تم بنجاح\nالرصيد الجديد: ${money(rows[0].balance_sar)}` : "✅ تم بنجاح";
}

async function handleOperatorCommand(text: string): Promise<string | null> {
  const [rawCommand, ...rest] = text.trim().split(/\s+/);
  const command = rawCommand.replace(/@\w+$/, "").toLowerCase();
  const target = rest[0] ?? "";

  const resolve = async (): Promise<ProfileFull | null> => {
    if (!target) return null;
    const found = await findMembers(target);
    return found.length === 1 ? found[0] : null;
  };

  switch (command) {
    case "/balance": {
      const profile = await resolve();
      if (!profile) return `تعذر تحديد الحساب من "${target}". استخدم بريداً كاملاً.`;
      return `📊 ${profile.display_name}\nالرصيد: ${money(profile.balance_sar)}\nالحالة: ${st(profile.account_status)}\nالباقة: ${profile.plan_name ?? "بدون"}`;
    }
    case "/add": {
      const amount = parseAmount(rest[1] ?? "");
      if (!target || Number.isNaN(amount)) return "الصيغة الصحيحة: /add <بريد> <المبلغ>";
      const profile = await resolve();
      if (!profile) return `تعذر تحديد الحساب من "${target}". استخدم بريداً كاملاً.`;
      return operatorApply(profile.id, amount, "funding");
    }
    case "/profit": {
      const amount = parseAmount(rest[1] ?? "");
      if (!target || Number.isNaN(amount)) return "الصيغة الصحيحة: /profit <بريد> <المبلغ>";
      const profile = await resolve();
      if (!profile) return `تعذر تحديد الحساب من "${target}". استخدم بريداً كاملاً.`;
      return operatorApply(profile.id, 0, "profit");
    }
    case "/activate": {
      const packageName = rest.slice(1).join(" ");
      if (!target || !packageName) return "الصيغة الصحيحة: /activate <بريد> <الباقة>";
      const profile = await resolve();
      if (!profile) return `تعذر تحديد الحساب من "${target}". استخدم بريداً كاملاً.`;
      return operatorApply(profile.id, 0, "activation", "active", packageName);
    }
    case "/pause": {
      const profile = await resolve();
      if (!profile) return `تعذر تحديد الحساب من "${target}". استخدم بريداً كاملاً.`;
      return operatorApply(profile.id, 0, "adjustment", "paused");
    }
    default:
      return null;
  }
}

// ---------- update routing ----------

function isOwner(userId: number | undefined): boolean {
  return Boolean(userId && OWNER_CHAT_ID && String(userId) === OWNER_CHAT_ID);
}

function isOperator(userId: number | undefined): boolean {
  return Boolean(userId && OPERATOR_CHAT_ID && String(userId) === OPERATOR_CHAT_ID);
}

async function answer(cb: NonNullable<TelegramUpdate["callback_query"]>, text: string, alert = false) {
  await tg("answerCallbackQuery", { callback_query_id: cb.id, text, show_alert: alert });
}

async function editKb(cb: NonNullable<TelegramUpdate["callback_query"]>, kb: Kb) {
  await tg("editMessageReplyMarkup", { chat_id: cb.message?.chat.id, message_id: cb.message?.message_id, reply_markup: kb });
}

async function handleCallback(cb: NonNullable<TelegramUpdate["callback_query"]>) {
  const data = cb.data ?? "";
  const chatId = cb.message?.chat.id;
  if (!isOwner(cb.from?.id)) {
    await answer(cb, "غير مصرح لك", true);
    return;
  }
  if (!chatId) {
    await answer(cb, "تعذر تحديد المحادثة", true);
    return;
  }

  // Legacy notify buttons: approve_<id> / reject_<id> (id is the request row id).
  {
    const legacy = data.match(/^(approve|reject)_(.+)$/);
    if (legacy) {
      const result = await applyReview(legacy[1], legacy[2]);
      await answer(cb, result, true);
      await tg("sendMessage", { chat_id: chatId, text: result });
      return;
    }
  }

  const [head, ...rest] = data.split("_");
  const arg = rest.join("_");

  switch (head) {
    case "noop":
      await answer(cb);
      return;
    case "menu":
      if (arg === "main") {
        await editKb(cb, mainMenu());
        await answer(cb);
      } else if (arg.startsWith("members")) {
        const page = Number(arg.split("_")[1] ?? 0);
        await tg("sendMessage", { chat_id: chatId, text: MENU_TITLE, reply_markup: mainMenu() }).catch(() => null);
        await sendMembers(chatId, page);
        await answer(cb);
      } else if (arg.startsWith("subs")) {
        await sendSubscriptions(chatId, Number(arg.slice("subs".length + 1) || 0));
        await answer(cb);
      } else if (arg === "pending") {
        await sendPending(chatId);
        await answer(cb);
      } else if (arg.startsWith("perf")) {
        await sendPerfMembers(chatId, Number(arg.slice("perf".length + 1) || 0));
        await answer(cb);
      } else if (arg === "stats") {
        await sendStats(chatId);
        await answer(cb);
      } else if (arg === "settings") {
        await sendSettings(chatId);
        await answer(cb);
      }
      return;
    case "members": {
      const page = Number(arg || 0);
      await sendMembers(chatId, page);
      await answer(cb);
      return;
    }
    case "members_f": {
      const [filter, pageRaw] = arg.split("_");
      await sendMembers(chatId, Number(pageRaw || 0), filter);
      await answer(cb);
      return;
    }
    case "search":
      await answer(cb, "أرسل: /search <اسم أو بريد>", true);
      return;
    case "member":
      await sendMember(chatId, arg);
      await answer(cb);
      return;
    case "balance":
      await sendBalance(chatId, arg);
      await answer(cb);
      return;
    case "plan_pick":
      await sendPlanPick(chatId, arg);
      await answer(cb);
      return;
    case "pending": {
      const [kind, pageRaw] = arg.split("_");
      await sendPendingList(chatId, kind, Number(pageRaw || 0));
      await answer(cb);
      return;
    }
    case "view": {
      const [kind, id] = arg.split("_");
      await sendRequestDetail(chatId, kind, id);
      await answer(cb);
      return;
    }
    case "broadcast":
      await answer(cb, "الإعلانات الجماعية تُرسل من لوحة تحكم الموقع لتأكيد المستلمين قبل الإرسال.", true);
      return;
    case "confirm": {
      // Confirmation gate: confirm_<action>_<id> | confirm_plan_<planId>_<userId>
      // | confirm_toggle_maintenance_<on|off> | confirm_perf_toggle_<perfId>_<userId>
      await answer(cb);
      let text = "";
      if (arg.startsWith("toggle_maintenance_")) text = await toggleMaintenance(arg.slice("toggle_maintenance_".length));
      else if (arg.startsWith("plan_")) {
        const withoutVerb = arg.slice("plan_".length);
        const planId = withoutVerb.slice(0, withoutVerb.lastIndexOf("_"));
        const userId = withoutVerb.slice(withoutVerb.lastIndexOf("_") + 1);
        text = await setPlan(userId, planId);
      } else if (arg.startsWith("perf_toggle_")) {
        const withoutVerb = arg.slice("perf_toggle_".length);
        const perfId = withoutVerb.slice(0, withoutVerb.lastIndexOf("_"));
        text = await togglePerf(perfId);
      } else if (arg.startsWith("approve_")) text = await applyReview("approve", arg.slice("approve_".length));
      else if (arg.startsWith("reject_")) text = await applyReview("reject", arg.slice("reject_".length));
      else if (arg.startsWith("act_")) {
        // confirm_act_<approve|reject|suspend|reactivate>_<userId>
        const withoutVerb = arg.slice("act_".length);
        const decision = withoutVerb.slice(0, withoutVerb.lastIndexOf("_"));
        const userId = withoutVerb.slice(withoutVerb.lastIndexOf("_") + 1);
        text = await applyReview(decision, userId);
      } else text = "⚠️ إجراء غير معروف";
      await tg("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [[{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] } });
      return;
    }
    case "perf":
      if (arg.startsWith("member_")) {
        await sendPerfDetail(chatId, arg.slice("member_".length));
        await answer(cb);
      } else if (arg.startsWith("add_")) {
        await answer(cb, "استخدم /setperf <البريد> <الحقل> <القيمة> ... لتحديث الأداء.", true);
      }
      return;
    case "msgs":
      await sendInbox(chatId, Number(arg || 0));
      await answer(cb);
      return;
    case "msgview":
      await sendMsgView(chatId, arg);
      await answer(cb);
      return;
    case "pay_settings":
      await sendPaySettings(chatId);
      await answer(cb);
      return;
    case "pays":
      await sendPendingList(chatId, "subs", Number(arg || 0));
      await answer(cb);
      return;
    case "myperf":
      await sendPerfDetail(chatId, arg);
      await answer(cb);
      return;
    case "perf_help":
      await answer(cb, `الصيغة: /setperf <البريد> <الحقل> <القيمة> ...\nالحقول: ${Object.keys(PERF_FIELDS).join(", ")}`, true);
      return;
    case "extend_ask":
      await answer(cb, "أرسل: /extend <البريد أو الاسم> <عدد الأيام>", true);
      return;
    case "reply":
      pendingOwnerReply.set(String(chatId), arg);
      await answer(cb, "اكتب نص الرد الآن وسيُرسل إلى العضو مباشرة.", true);
      return;
    case "confirmop": {
      // confirmop_ok | confirmop_no | confirmop_subcancel_<uid> | confirmop_subreact_<uid>
      await answer(cb);
      let text = "⚠️ إجراء غير معروف";
      if (arg === "ok") {
        const act = pendingOwnerAction.get(String(chatId));
        pendingOwnerAction.delete(String(chatId));
        text = act ? await runPendingAction(act) : "⚠️ لا يوجد إجراء معلق. أعد الأمر من جديد.";
      } else if (arg === "no") {
        pendingOwnerAction.delete(String(chatId));
        text = "تم الإلغاء.";
      } else if (arg.startsWith("subcancel_")) {
        text = await applySubscriptionAdmin(arg.slice("subcancel_".length), "cancel");
      } else if (arg.startsWith("subreact_")) {
        text = await applySubscriptionAdmin(arg.slice("subreact_".length), "reactivate");
      }
      await tg("sendMessage", { chat_id: chatId, text });
      return;
    }
    case "sub": {
      const profile = await loadProfile(arg);
      await tg("sendMessage", {
        chat_id: chatId,
        text: profile ? `⭐ اشتراك\n${profileCard(profile)}` : "العضو غير موجود.",
        reply_markup: { inline_keyboard: [[{ text: "🔙 رجوع", callback_data: "menu_subs_0" }]] },
      });
      await answer(cb);
      return;
    }
    default:
      await answer(cb, "زر غير معروف", true);
  }
}

async function togglePerf(perfId: string): Promise<string> {
  const { data } = await supabase.from("performance_records").select("is_published").eq("id", perfId).maybeSingle();
  const current = (data as { is_published: boolean } | null)?.is_published;
  if (current === undefined || current === null) return "⚠️ السجل غير موجود";
  const { error } = await supabase.from("performance_records").update({ is_published: !current }).eq("id", perfId);
  if (error) return "⚠️ فشل تحديث السجل";
  await supabase.from("admin_actions").insert({
    actor_label: "telegram",
    action: "tg_perf_toggle",
    target_type: "performance",
    target_id: perfId,
    details: { previous: current, next: !current },
  });
  return `✅ السجل الآن ${!current ? "منشور" : "مخفي"}`;
}

async function handleMessage(msg: NonNullable<TelegramUpdate["message"]>) {
  const chatId = msg.chat.id;
  const senderId = msg.from?.id;
  if (!senderId) return;
  if (!isOwner(senderId) && !isOperator(senderId)) {
    await handleMemberMessage(msg);
    return;
  }
  const text = msg.text?.trim() ?? "";

  // Pending owner reply: the next free-text owner message goes to the member.
  if (isOwner(senderId) && !text.startsWith("/")) {
    const target = pendingOwnerReply.get(String(chatId));
    if (target) {
      pendingOwnerReply.delete(String(chatId));
      await tg("sendMessage", { chat_id: chatId, text: await applyOwnerReply(target, text) });
      return;
    }
  }

  // Operator commands work for both the owner and the operator chat.
  if (text.startsWith("/")) {
    const operatorReply = await handleOperatorCommand(text);
    if (operatorReply !== null) {
      await tg("sendMessage", { chat_id: chatId, text: operatorReply });
      return;
    }
  }

  if (!isOwner(senderId)) {
    await tg("sendMessage", { chat_id: chatId, text: "هذا البوت مخصص لإدارة منصة التسامي." });
    return;
  }

  if (text.startsWith("/search ")) {
    const q = text.slice("/search ".length);
    const found = await findMembers(q);
    await tg("sendMessage", {
      chat_id: chatId,
      text: found.length ? `نتائج البحث عن "${q}":` : `لا نتائج عن "${q}".`,
      reply_markup: found.length ? { inline_keyboard: [...found.map(memberRow), [{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] } : { inline_keyboard: [[{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] },
    });
    return;
  }

  if (text === "/start" || text === "/admin" || text === "/help") {
    await sendMenu(chatId);
    return;
  }

  await tg("sendMessage", {
    chat_id: chatId,
    text: "استخدم /admin لفتح مركز التحكم، أو /search <اسم أو بريد> للبحث عن عضو، أو /balance <بريد> للاستعلام عن حساب.",
  });
}

async function fetchAndNotify(event: OwnerEvent, id: string): Promise<boolean> {
  if (event === "registration") {
    const profile = await loadProfile(id);
    if (!profile) return false;
    const sent = await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🆕 تسجيل جديد\n${profileCard(profile)}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ موافقة", callback_data: `confirm_approve_${id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_${id}` },
        { text: "👁 التفاصيل", callback_data: `member_${id}` },
      ]] },
    });
    return Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
  }

  if (event === "deposit") {
    const { data } = await supabase.from("deposit_requests").select("id, reference, amount, currency, user_id, status").eq("id", id).maybeSingle();
    const row = data as Record<string, unknown> | null;
    if (!row) return false;
    const member = await loadProfile(String(row.user_id));
    const sent = await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `💳 إيداع جديد\nالعضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})\nالمبلغ: ${money(row.amount as number, row.currency as string)}\nالمرجع: ${row.reference}\nالحالة: ${st(String(row.status))}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ اعتماد", callback_data: `confirm_approve_${row.id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_${row.id}` },
        { text: "👁 التفاصيل", callback_data: `view_deposits_${row.id}` },
      ]] },
    });
    return Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
  }

  if (event === "withdrawal") {
    const { data } = await supabase.from("withdrawal_requests").select("id, reference, amount, fee, user_id, status").eq("id", id).maybeSingle();
    const row = data as Record<string, unknown> | null;
    if (!row) return false;
    const member = await loadProfile(String(row.user_id));
    const sent = await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🏧 طلب سحب\nالعضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})\nالمبلغ: ${money(row.amount as number)}\nالرسوم: ${money(row.fee as number)}\nالمرجع: ${row.reference}\nالحالة: ${st(String(row.status))}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ موافقة", callback_data: `confirm_approve_${row.id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_${row.id}` },
        { text: "👁 التفاصيل", callback_data: `view_withdrawals_${row.id}` },
      ]] },
    });
    return Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
  }

  if (event === "subscription") {
    const { data } = await supabase.from("subscription_requests").select("id, user_id, status, plan_id, payment_method, payment_reference, receipt_path, charged_amount, created_at, plans(name_ar, name_en, price)").eq("id", id).maybeSingle();
    const row = data as SubscriptionRow | null;
    if (!row) return false;
    const member = await loadProfile(row.user_id);
    const planName = row.plans?.name_ar ?? "—";
    const planPrice = row.plans?.price == null ? "بدون سعر" : money(row.plans.price);
    const method = METHOD_AR[row.payment_method ?? ""] ?? row.payment_method ?? "—";
    const lines = [
      "⭐ طلب اشتراك مدفوع",
      `👤 العضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})`,
      `🆔 معرّف العضو: ${row.user_id.slice(0, 8)}…`,
      `⭐ الباقة: ${planName}`,
      `💵 السعر: ${planPrice}`,
      `💳 طريقة الدفع: ${method}`,
      `🔗 مرجع الدفع / TxID: ${row.payment_reference ?? "—"}`,
      `📅 تاريخ الإرسال: ${fmtDate(row.created_at)}`,
      `💠 الحالة: ${st(row.status)}`,
    ];
    const receipt = await receiptLink(row.receipt_path);
    const sent = await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: lines.join("\n"),
      reply_markup: { inline_keyboard: [
        [
          { text: "✅ اعتماد الاشتراك", callback_data: `confirm_approve_${row.id}` },
          { text: "❌ رفض الدفع", callback_data: `confirm_reject_${row.id}` },
        ],
        [
          ...(receipt ? [{ text: "🧾 عرض الإيصال", url: receipt }] : []),
          { text: "👁 تفاصيل العضو", callback_data: `member_${row.user_id}` },
        ],
      ] },
    });
    return Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
  }

  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as TelegramUpdate & NotifyBody & { action?: string; secret?: string };

    if (body.action === "webhook_setup" && body.secret !== BOT_TOKEN) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (body.action === "webhook_setup") {
      await ensureWebhook();
      const hook = await tg("getWebhookInfo", {});
      const bot = await tg("getMe", {});
      const hookInfo = (hook && typeof hook === "object" && "result" in hook) ? hook.result as Record<string, unknown> : null;
      const botInfo = (bot && typeof bot === "object" && "result" in bot) ? bot.result as { username?: string } | null : null;
      return new Response(JSON.stringify({
        ok: true,
        bot_username: botInfo?.username ?? null,
        webhook_url: hookInfo?.url ?? null,
        pending_updates: hookInfo?.pending_update_count ?? 0,
        last_error: hookInfo?.last_error_message ?? null,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Protected one-time setup / status check. The shared secret is the bot
    // token itself — it never appears in the response.
    if (body.action === "webhook_status") {
      if (!body.secret || body.secret !== BOT_TOKEN) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const hook = await tg("getWebhookInfo", {});
      const bot = await tg("getMe", {});
      const hookInfo = (hook && typeof hook === "object" && "result" in hook) ? hook.result as Record<string, unknown> : null;
      const botInfo = (bot && typeof bot === "object" && "result" in bot) ? bot.result as { username?: string } | null : null;
      return new Response(JSON.stringify({
        ok: true,
        bot_username: botInfo?.username ?? null,
        webhook_url: hookInfo?.url ?? null,
        pending_updates: hookInfo?.pending_update_count ?? 0,
        last_error: hookInfo?.last_error_message ?? null,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Protected end-to-end self test: runs the exact review RPC a Telegram
    // button runs, on a target the request names. Secret is the bot token.
    if (body.action === "selftest_review") {
      if (!body.secret || body.secret !== BOT_TOKEN) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (!body.id) {
        return new Response(JSON.stringify({ error: "Missing id" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const result = await applyReview("approve", body.id);
      const { data: after } = await supabase.from("profiles").select("account_status, subscription_status").eq("id", body.id).maybeSingle();
      return new Response(JSON.stringify({ ok: true, review_result: result, profile_after: after }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Protected live-delivery probe: sends a real Telegram message to the
    // owner chat and reports whether Telegram accepted it.
    if (body.action === "selftest_send") {
      if (!body.secret || body.secret !== BOT_TOKEN) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const sent = await tg("sendMessage", { chat_id: OWNER_CHAT_ID, text: "🧪 اختبار إرسال من مركز تحكم التسامي — إذا وصلتك هذه الرسالة فالإشعارات تعمل." });
      const sentOk = Boolean(sent && typeof sent === "object" && "ok" in sent && (sent as { ok: boolean }).ok);
      const sentDesc = (sent as { description?: string } | null)?.description ?? null;
      return new Response(JSON.stringify({ ok: sentOk, telegram_description: sentDesc }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.callback_query) {
      await handleCallback(body.callback_query);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.event && body.id) {
      await ensureWebhook();
      const delivery = await fetchAndNotify(body.event, body.id);
      return new Response(JSON.stringify({ ok: true, telegram_delivery: delivery }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.message) {
      await handleMessage(body.message);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    console.error("notify-owner failed", err);
    return new Response(JSON.stringify({ error: "Unexpected server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
