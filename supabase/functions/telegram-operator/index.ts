// Telegram operator webhook for Tasami AI.
// Lets the team activate accounts, add balance, and record profit from a Telegram chat.
// Setup: create a Telegram bot, point its webhook at this function, and store the
// bot token and the authorized operator chat id as edge function secrets
// (TELEGRAM_BOT_TOKEN, TELEGRAM_OPERATOR_CHAT_ID).

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type TelegramUpdate = {
  message?: {
    chat: { id: number };
    text?: string;
  };
};

type OperatorProfile = {
  user_id: string;
  email: string | null;
  display_name: string;
  balance_sar: number;
  account_status: string;
  active_package: string | null;
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

function helpText(): string {
  return [
    "أوامر التسامي المتاحة:",
    "",
    "/search <بريد أو اسم> — البحث عن حساب",
    "/balance <بريد أو اسم> — عرض رصيد الحساب وحالته",
    "/add <بريد أو اسم> <المبلغ> — إضافة رصيد (يمكن أن تكون سالبة)",
    "/profit <بريد أو اسم> <المبلغ> — تسجيل ربح اليوم",
    "/activate <بريد أو اسم> <الباقة> — تفعيل الحساب وتعيين الباقة",
    "/pause <بريد أو اسم> — إيقاف الحساب مؤقتاً",
    "",
    "مثال: /add omar@example.com 500",
  ].join("\n");
}

function parseAmount(raw: string): number {
  if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) return Number.NaN;
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > 1000000) return Number.NaN;
  return Math.round(value * 100) / 100;
}

async function sendTelegram(chatId: number | string, text: string) {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

async function findUser(query: string): Promise<OperatorProfile | null> {
  const { data, error } = await supabase.rpc("operator_find_users", { p_query: query });
  if (error) throw new Error(`lookup failed: ${error.message}`);
  const rows = (data ?? []) as OperatorProfile[];
  return rows.length === 1 ? rows[0] : null;
}

async function applyChange(
  userId: string,
  amountSar: number,
  eventType: "funding" | "activation" | "package_change" | "profit" | "adjustment",
  note: string,
  accountStatus?: string,
  activePackage?: string,
) {
  const { data, error } = await supabase.rpc("operator_account_change", {
    p_user_id: userId,
    p_amount_sar: amountSar,
    p_event_type: eventType,
    p_note: note,
    p_account_status: accountStatus ?? null,
    p_active_package: activePackage ?? null,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { balance_sar: number; account_status: string }[];
  return rows[0];
}

function describe(profile: { email: string | null; display_name: string; balance_sar: number; account_status: string; active_package: string | null }): string {
  return [
    `الحساب: ${profile.display_name}${profile.email ? ` (${profile.email})` : ""}`,
    `الرصيد: ${profile.balance_sar} ر.س`,
    `الحالة: ${profile.account_status}`,
    `الباقة: ${profile.active_package ?? "بدون"}`,
  ].join("\n");
}

async function handleCommand(text: string): Promise<string> {
  const [rawCommand, ...rest] = text.trim().split(/\s+/);
  const command = rawCommand.replace(/@\w+$/, "").toLowerCase();
  const query = rest[0] ?? "";

  switch (command) {
    case "/start":
    case "/help":
      return helpText();

    case "/search": {
      if (!query) return "اكتب بريداً أو اسماً بعد الأمر. مثال: /search omar@example.com";
      const { data, error } = await supabase.rpc("operator_find_users", { p_query: query });
      if (error) return `تعذر البحث: ${error.message}`;
      const rows = (data ?? []) as OperatorProfile[];
      if (rows.length === 0) return "لا توجد نتائج مطابقة.";
      return rows.map(describe).join("\n\n");
    }

    case "/balance": {
      if (!query) return "اكتب بريداً أو اسماً بعد الأمر. مثال: /balance omar@example.com";
      const profile = await findUser(query);
      if (!profile) return rowsCountMessage(query);
      return describe(profile);
    }

    case "/add":
    case "/profit": {
      const [target, rawAmount] = rest;
      const amount = rawAmount ? parseAmount(rawAmount) : Number.NaN;
      if (!target || Number.isNaN(amount)) {
        return `الصيغة الصحيحة: ${command} <بريد أو اسم> <المبلغ>`;
      }
      const profile = await findUser(target);
      if (!profile) return rowsCountMessage(target);
      const eventType = command === "/profit" ? "profit" : "funding";
      const updated = await applyChange(profile.user_id, amount, eventType, `${eventType} via Telegram`);
      return `تم بنجاح.\nالرصيد الجديد: ${updated.balance_sar} ر.س`;
    }

    case "/activate": {
      const [target, ...packageParts] = rest;
      const packageName = packageParts.join(" ");
      if (!target || !packageName) return "الصيغة الصحيحة: /activate <بريد أو اسم> <الباقة>";
      const profile = await findUser(target);
      if (!profile) return rowsCountMessage(target);
      await applyChange(profile.user_id, 0, "activation", `activation via Telegram`, "active", packageName);
      return `تم تفعيل الحساب على باقة ${packageName}.`;
    }

    case "/pause": {
      if (!query) return "الصيغة الصحيحة: /pause <بريد أو اسم>";
      const profile = await findUser(query);
      if (!profile) return rowsCountMessage(query);
      await applyChange(profile.user_id, 0, "adjustment", "pause via Telegram", "paused");
      return "تم إيقاف الحساب مؤقتاً.";
    }

    default:
      return "أمر غير معروف. أرسل /help لعرض الأوامر.";
  }
}

function rowsCountMessage(query: string): string {
  return `تعذر تحديد الحساب من "${query}". استخدم /search لعرض النتائج ثم أعد الأمر ببريد كامل.`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const secretHeader = Deno.env.get("TELEGRAM_OPERATOR_CHAT_ID") ?? "";
    if (!secretHeader) {
      return new Response(JSON.stringify({ error: "Operator chat id is not configured" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const update = (await req.json()) as TelegramUpdate;
    const message = update.message;
    if (!message?.text) {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const chatId = String(message.chat.id);
    if (chatId !== secretHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized chat" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const reply = await handleCommand(message.text);
    await sendTelegram(chatId, reply);

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("telegram-operator failed", err);
    return new Response(JSON.stringify({ error: "Unexpected server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
