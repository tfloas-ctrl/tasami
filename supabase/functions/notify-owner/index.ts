// TASAMI Owner Control Center — Telegram bot backend.
// Extends the original notification bot with an interactive administration
// dashboard: member management, subscriptions, pending requests, performance,
// statistics, broadcasts, and settings — all authorized against OWNER_CHAT_ID.
// Setup secrets: TELEGRAM_BOT_TOKEN, OWNER_CHAT_ID (edge function secrets).

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type OwnerEvent = "registration" | "deposit" | "withdrawal" | "subscription" | "status";

type TelegramUpdate = {
  callback_query?: {
    id: string;
    data?: string;
    from?: { id: number };
    message?: { chat: { id: number }; message_id: number };
  };
  message?: {
    chat: { id: number };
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
    return await res.json().catch(() => null);
  } catch (cause) {
    console.error(`telegram ${method} failed`, cause);
    return null;
  }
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
};

type RequestRow = {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
  member_label: string;
  detail: string;
};

// ---------- data access ----------

async function loadProfile(id: string): Promise<ProfileFull | null> {
  const { data } = await supabase
    .from("profiles")
    .select(`id, display_name, email, username, phone, country, country_code, date_of_birth,
      balance_sar, account_status, role, subscription_status, subscription_expires_at, created_at,
      plans(name_ar)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as ProfileFull & { plans: { name_ar: string } | null };
  return { ...row, plan_name: row.plans?.name_ar ?? null };
}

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
    [{ text: "📥 الطلبات المعلقة", callback_data: "menu_pending" }, { text: "💰 إدارة الأداء", callback_data: "menu_perf_0" }],
    [{ text: "📊 إحصائيات المنصة", callback_data: "menu_stats" }, { text: "📢 مركز الإعلانات", callback_data: "broadcast_ask" }],
    [{ text: "⚙️ إعدادات النظام", callback_data: "menu_settings" }],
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
  const approveVerb = kind === "registrations" ? "approve_account" : kind === "subs" ? "approve_sub" : kind === "withdrawals" ? "approve_wd" : "approve_dep";
  const rejectVerb = kind === "registrations" ? "reject_account" : kind === "subs" ? "reject_sub" : kind === "withdrawals" ? "reject_wd" : "reject_dep";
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
  kb.inline_keyboard.push([
    { text: "💰 الأداء", callback_data: `perf_member_${id}` },
    { text: "📊 الرصيد", callback_data: `balance_${id}` },
  ]);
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

const PERF_ACTIONS: Array<{ key: string; label: string }> = [
  { key: "view", label: "عرض السجلات" },
  { key: "add", label: "إضافة سجل" },
  { key: "toggle", label: "إخفاء/إظهار" },
];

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

async function sendPerfMember(chatId: number | string, userId: string) {
  const { data: perf } = await supabase.from("performance_records").select("id, display_name, plan_name, return_pct, is_published, is_demo, period_label").eq("display_name", (await loadProfile(userId))?.display_name ?? "").order("created_at", { ascending: false }).limit(10);
  const rows = (perf ?? []) as { id: string; display_name: string; plan_name: string; return_pct: number | null; is_published: boolean; is_demo: boolean; period_label: string }[];
  const profile = await loadProfile(userId);
  const text = [
    `💰 أداء ${profile?.display_name ?? "—"}`,
    rows.length ? "" : "لا توجد سجلات أداء مسجلة.",
    ...rows.map((r) => `  ${r.period_label} · ${r.plan_name} · ${r.return_pct ?? 0}% · ${r.is_published ? "منشور" : "مخفي"}${r.is_demo ? " · توضيحي" : ""}`),
  ].join("\n");
  const kb: Kb = { inline_keyboard: [
    [{ text: "➕ إضافة سجل أداء", callback_data: `perf_add_${userId}` }],
    ...(rows.length ? [[{ text: "👁 إخفاء/إظهار آخر سجل", callback_data: `confirm_perf_toggle_${rows[0].id}_${userId}` }]] : []),
    [{ text: "🔙 رجوع", callback_data: `member_${userId}` }],
  ] };
  await tg("sendMessage", { chat_id: chatId, text, reply_markup: kb });
}

// ---------- actions ----------

async function applyReview(action: string, id: string): Promise<string> {
  const note = "عبر مركز التحكم (تيليجرام)";
  let rpcAction = "";
  if (action.startsWith("approve_")) {
    const verb = action.slice("approve_".length);
    rpcAction = verb === "account" ? "approve" : `approve_${verb}`;
  } else if (action.startsWith("reject_")) {
    const verb = action.slice("reject_".length);
    rpcAction = verb === "account" ? "reject" : `reject_${verb}`;
  } else {
    return "⚠️ إجراء غير معروف";
  }
  const { error } = await supabase.rpc("admin_review_request", { p_request_id: id, p_action: rpcAction, p_note: note });
  if (error) {
    const already = /already|invalid state/i.test(error.message);
    return already ? "ℹ️ تمت معالجة هذا الطلب مسبقاً" : `⚠️ فشل: ${error.message}`;
  }
  return rpcAction.startsWith("approve") ? "✅ تمت الموافقة بنجاح" : "❌ تم الرفض بنجاح";
}

async function setPlan(userId: string, planId: string): Promise<string> {
  const { data: plan } = await supabase.from("plans").select("name_ar, duration_days").eq("id", planId).maybeSingle();
  if (!plan) return "⚠️ الباقة غير موجودة";
  const p = plan as { name_ar: string; duration_days: number };
  const { error } = await supabase
    .from("profiles")
    .update({
      plan_id: planId,
      active_package: p.name_ar,
      subscription_status: "active",
      subscription_started_at: new Date().toISOString(),
      subscription_expires_at: new Date(Date.now() + p.duration_days * 86400000).toISOString(),
    })
    .eq("id", userId);
  if (error) return `⚠️ فشل تعيين الباقة: ${error.message}`;
  await supabase.from("admin_actions").insert({
    actor_label: "telegram",
    action: "tg_plan_set",
    target_type: "profile",
    target_id: userId,
    details: { plan_id: planId, plan_name: p.name_ar, duration_days: p.duration_days },
  });
  return `✅ تم تفعيل باقة ${p.name_ar} لمدة ${p.duration_days} يوماً`;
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

// ---------- broadcast ----------

async function broadcast(targets: string[], text: string, planFilter?: string): Promise<string> {
  let builder = supabase.from("profiles").select("id, telegram_chat_id");
  if (planFilter) builder = builder.eq("plan_id", planFilter);
  if (targets[0] === "active_subs") builder = builder.eq("subscription_status", "active");
  else if (targets[0] === "active") builder = builder.eq("account_status", "active");
  else if (targets[0] === "all") builder = builder.in("account_status", ["active", "pending"]);
  const { data } = await builder.limit(200);
  const rows = (data ?? []) as { id: string; telegram_chat_id: string | null }[];
  let sent = 0;
  let failed = 0;
  for (const row of rows) {
    if (!row.telegram_chat_id) continue;
    const res = await tg("sendMessage", { chat_id: row.telegram_chat_id, text });
    if (res && typeof res === "object" && "ok" in res && (res as { ok: boolean }).ok) sent++;
    else failed++;
  }
  return `📢 تم الإرسال إلى ${sent} عضو${failed ? ` · فشل: ${failed}` : ""}${rows.length - sent - failed > 0 ? ` · بدون محادثة تيليجرام: ${rows.length - sent - failed}` : ""}`;
}

// ---------- update routing ----------

function isAuthorized(userId: number | undefined): boolean {
  return Boolean(userId && OWNER_CHAT_ID && String(userId) === OWNER_CHAT_ID);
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
  if (!isAuthorized(cb.from?.id)) {
    await answer(cb, "غير مصرح لك", true);
    return;
  }
  if (!chatId) {
    await answer(cb, "تعذر تحديد المحادثة", true);
    return;
  }

  // Legacy notify buttons: approve_/reject_ (id is the request row id).
  if (data.startsWith("approve_") || data.startsWith("reject_")) {
    const result = await applyReview(data, data.split("_", 2)[1]);
    await answer(cb, result, true);
    await tg("sendMessage", { chat_id: chatId, text: result });
    return;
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
      // Confirmation gate: confirm_<action>_<id> or confirm_<action>_<extra>_<id>
      await answer(cb);
      const parts = arg.split("_");
      const action = parts.shift() ?? "";
      const id = parts.pop() ?? "";
      const extra = parts.join("_");
      let text = "";
      if (action === "toggle_maintenance") text = await toggleMaintenance(id);
      else if (action === "plan") text = await setPlan(id, extra);
      else if (action === "perf_toggle") text = await togglePerf(id);
      else if (action.startsWith("approve_") || action.startsWith("reject_")) text = await applyReview(action, id);
      else text = "⚠️ إجراء غير معروف";
      await tg("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [[{ text: "🔙 القائمة الرئيسية", callback_data: "menu_main" }]] } });
      return;
    }
    case "perf":
      if (arg.startsWith("member_")) {
        await sendPerfMember(chatId, arg.slice("member_".length));
        await answer(cb);
      } else if (arg.startsWith("add_")) {
        await answer(cb, "إضافة سجلات الأداء تتم من لوحة تحكم الموقع لضمان دقة البيانات.", true);
      }
      return;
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
  if (!isAuthorized((msg as { from?: { id: number } }).from?.id)) {
    // Silently ignore unauthorized text to avoid leaking the bot's purpose.
    return;
  }
  const text = msg.text?.trim() ?? "";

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
    text: "استخدم /admin لفتح مركز التحكم، أو /search <اسم أو بريد> للبحث عن عضو.",
  });
}

async function fetchAndNotify(event: OwnerEvent, id: string) {
  if (event === "registration") {
    const profile = await loadProfile(id);
    if (!profile) return;
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🆕 تسجيل جديد\n${profileCard(profile)}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ موافقة", callback_data: `confirm_approve_account_${id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_account_${id}` },
        { text: "👁 التفاصيل", callback_data: `member_${id}` },
      ]] },
    });
    return;
  }

  if (event === "deposit") {
    const { data } = await supabase.from("deposit_requests").select("id, reference, amount, currency, user_id, status").eq("id", id).maybeSingle();
    const row = data as (DepositRow & { id: string }) | null;
    if (!row) return;
    const member = await loadProfile(row.user_id);
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `💳 إيداع جديد\nالعضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})\nالمبلغ: ${money(row.amount, row.currency)}\nالمرجع: ${row.reference}\nالحالة: ${st(row.status)}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ اعتماد", callback_data: `confirm_approve_dep_${row.id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_dep_${row.id}` },
        { text: "👁 التفاصيل", callback_data: `view_deposits_${row.id}` },
      ]] },
    });
    return;
  }

  if (event === "withdrawal") {
    const { data } = await supabase.from("withdrawal_requests").select("id, reference, amount, fee, user_id, status").eq("id", id).maybeSingle();
    const row = data as WithdrawalRow | null;
    if (!row) return;
    const member = await loadProfile(row.user_id);
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🏧 طلب سحب\nالعضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})\nالمبلغ: ${money(row.amount)}\nالرسوم: ${money(row.fee)}\nالمرجع: ${row.reference}\nالحالة: ${st(row.status)}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ موافقة", callback_data: `confirm_approve_wd_${row.id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_wd_${row.id}` },
        { text: "👁 التفاصيل", callback_data: `view_withdrawals_${row.id}` },
      ]] },
    });
    return;
  }

  if (event === "subscription") {
    const { data } = await supabase.from("subscription_requests").select("id, user_id, status, plan_id, plans(name_ar, name_en, price)").eq("id", id).maybeSingle();
    const row = data as SubscriptionRow | null;
    if (!row) return;
    const member = await loadProfile(row.user_id);
    const planName = row.plans?.name_ar ?? "—";
    const planPrice = row.plans?.price == null ? "بدون سعر" : money(row.plans.price);
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `⭐ طلب اشتراك\nالعضو: ${member?.display_name ?? "—"} (${member?.email ?? "—"})\nالباقة: ${planName}\nالسعر: ${planPrice}\nالحالة: ${st(row.status)}`,
      reply_markup: { inline_keyboard: [[
        { text: "✅ تفعيل", callback_data: `confirm_approve_sub_${row.id}` },
        { text: "❌ رفض", callback_data: `confirm_reject_sub_${row.id}` },
        { text: "👁 التفاصيل", callback_data: `view_subs_${row.id}` },
      ]] },
    });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as TelegramUpdate & NotifyBody;

    if (body.callback_query) {
      await handleCallback(body.callback_query);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.event && body.id) {
      await fetchAndNotify(body.event, body.id);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.message) {
      await handleMessage(body.message);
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
