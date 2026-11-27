// Telegram owner notifications for TASAMI.
// Sends a formatted alert when a member registers, deposits, withdraws, or
// requests a subscription, with inline Approve/Reject buttons wired to the
// admin_review_request RPC. Setup secrets: TELEGRAM_BOT_TOKEN and
// OWNER_CHAT_ID (edge function secrets, set in the Supabase dashboard).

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

type AccountRow = { id: string; display_name: string; email: string | null; account_status: string };
type DepositRow = { id: string; reference: string; amount: number; currency: string | null; user_id: string; status: string };
type WithdrawalRow = { id: string; reference: string; amount: number; fee: number; user_id: string; status: string };
type SubscriptionRow = { id: string; user_id: string; status: string; plan_id: string; plans: { name_ar: string; name_en: string; price: number | null } | null };
type ProfileRow = { display_name: string; email: string | null };

const money = (n: number, currency: string | null) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency ?? "SAR"}`;

function keyboard(id: string): { inline_keyboard: { text: string; callback_data: string }[][] } {
  return { inline_keyboard: [[
    { text: "✅ موافقة", callback_data: `approve_${id}` },
    { text: "❌ رفض", callback_data: `reject_${id}` },
  ]] };
}

async function fetchAndNotify(event: OwnerEvent, id: string) {
  if (event === "registration") {
    const { data } = await supabase.from("profiles").select("id, display_name, email, account_status").eq("id", id).maybeSingle();
    const row = data as AccountRow | null;
    if (!row) return;
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🆕 تسجيل جديد\nالاسم: ${row.display_name}\nالبريد: ${row.email ?? "—"}\nالحالة: ${row.account_status}`,
      reply_markup: keyboard(row.id),
    });
    return;
  }

  if (event === "deposit") {
    const { data } = await supabase.from("deposit_requests").select("id, reference, amount, currency, user_id, status").eq("id", id).maybeSingle();
    const row = data as DepositRow | null;
    if (!row) return;
    const { data: p } = await supabase.from("profiles").select("display_name, email").eq("id", row.user_id).maybeSingle();
    const member = (p as ProfileRow | null) ?? { display_name: "—", email: null };
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `💳 إيداع جديد\nالعضو: ${member.display_name} (${member.email ?? "—"})\nالمبلغ: ${money(row.amount, row.currency)}\nالمرجع: ${row.reference}\nالحالة: ${row.status}`,
      reply_markup: keyboard(row.id),
    });
    return;
  }

  if (event === "withdrawal") {
    const { data } = await supabase.from("withdrawal_requests").select("id, reference, amount, fee, user_id, status").eq("id", id).maybeSingle();
    const row = data as WithdrawalRow | null;
    if (!row) return;
    const { data: p } = await supabase.from("profiles").select("display_name, email").eq("id", row.user_id).maybeSingle();
    const member = (p as ProfileRow | null) ?? { display_name: "—", email: null };
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `🏧 طلب سحب\nالعضو: ${member.display_name} (${member.email ?? "—"})\nالمبلغ: ${money(row.amount, null)}\nالرسوم: ${money(row.fee, null)}\nالمرجع: ${row.reference}\nالحالة: ${row.status}`,
      reply_markup: keyboard(row.id),
    });
    return;
  }

  if (event === "subscription") {
    const { data } = await supabase.from("subscription_requests").select("id, user_id, status, plan_id, plans(name_ar, name_en, price)").eq("id", id).maybeSingle();
    const row = data as SubscriptionRow | null;
    if (!row) return;
    const { data: p } = await supabase.from("profiles").select("display_name, email").eq("id", row.user_id).maybeSingle();
    const member = (p as ProfileRow | null) ?? { display_name: "—", email: null };
    const planName = row.plans?.name_ar ?? "—";
    const planPrice = row.plans?.price == null ? "بدون سعر" : money(row.plans.price, null);
    await tg("sendMessage", {
      chat_id: OWNER_CHAT_ID,
      text: `⭐ طلب اشتراك\nالعضو: ${member.display_name} (${member.email ?? "—"})\nالباقة: ${planName}\nالسعر: ${planPrice}\nالحالة: ${row.status}`,
      reply_markup: keyboard(row.id),
    });
  }
}

async function answerCallback(cb: NonNullable<TelegramUpdate["callback_query"]>) {
  const data = cb.data ?? "";
  const [verb, id] = data.split("_", 2);
  const approve = verb === "approve";
  const reject = verb === "reject";
  if ((!approve && !reject) || !id) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "زر غير معروف", show_alert: true });
    return;
  }
  if (String(cb.from?.id ?? "") !== OWNER_CHAT_ID) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "غير مصرح لك", show_alert: true });
    return;
  }
  const { error } = await supabase.rpc("admin_review_request", {
    p_request_id: id,
    p_action: data,
    p_note: approve ? "تمت الموافقة عبر تيليجرام" : "تم الرفض عبر تيليجرام",
  });
  if (error) {
    const already = /already|invalid state/i.test(error.message);
    await tg("answerCallbackQuery", {
      callback_query_id: cb.id,
      text: already ? "تمت معالجة هذا الطلب مسبقاً" : "تعذر تنفيذ الإجراء",
      show_alert: !already,
    });
    await tg("sendMessage", { chat_id: OWNER_CHAT_ID, text: already ? `ℹ️ الطلب مُعالج مسبقاً.\n${id}` : `⚠️ فشل تنفيذ الإجراء.\n${id}` });
    return;
  }
  await tg("answerCallbackQuery", { callback_query_id: cb.id, text: approve ? "تمت الموافقة" : "تم الرفض" });
  await tg("editMessageReplyMarkup", { chat_id: cb.message?.chat.id, message_id: cb.message?.message_id, reply_markup: { inline_keyboard: [[
    { text: approve ? "✅ تمت الموافقة" : "✅ موافقة", callback_data: `noop_${id}` },
    { text: reject ? "❌ تم الرفض" : "❌ رفض", callback_data: `noop_${id}` },
  ]] } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as TelegramUpdate & NotifyBody;

    if (body.callback_query) {
      await answerCallback(body.callback_query);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.event && body.id) {
      await fetchAndNotify(body.event, body.id);
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.message?.text) {
      // Manual text message: print current configuration status.
      await tg("sendMessage", {
        chat_id: body.message.chat.id,
        text: BOT_TOKEN && OWNER_CHAT_ID ? "✅ التهيئة سليمة. ستصلك التنبيهات هنا مع أزرار الموافقة والرفض." : "⚠️ أكمل الإعداد: أضف TELEGRAM_BOT_TOKEN و OWNER_CHAT_ID كأسرار للوظيفة.",
      });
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
