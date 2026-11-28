# Project memory

## Product intent & audience

- Luxury trading and copy-trading web application with AI bot, profit dashboard, and animations.
- Founded 2016; deployed on Vercel.
- Audience: Arabic-speaking traders/investors seeking premium copy-trading and subscription plans.

## Brand personality & voice

- Brand name: **TASAMI**; premium/luxury positioning.
- UI language: Arabic, RTL direction.
- Voice: polished, trustworthy, high-end financial; error messages in Arabic (e.g., "تعذر تحميل الباقات الآن").

## Visual design & UX direction

- Preserve existing premium TASAMI design: colors, animations, layout, RTL, responsive behavior.
- Do not redesign or change visual identity.
- Pages already implement graceful error states with retry buttons and empty-state ("قريباً") handling — no blank screens.
- Stack: Vite + React, Tailwind CSS, Lucide React icons, `@/` alias → `src/`.

## Decisions, constraints & rationale

- Backend: Supabase (database, RLS, functions). Frontend reads via anon/public key.
- DB tables include: membership plans/packages, site settings (FAQ stored here), performance models, deposits, withdrawals, subscriptions, notifications.
- `is_admin()` Postgres function is invoked inside RLS read policies for packages and performance tables; it must remain executable by `anon`/public or all non-authenticated reads fail with `permission denied for function is_admin` (surfaced as Arabic "تعذر تحميل…" errors). Revoking exec was a prior false-positive security fix — restored.
- Default data exists and is correct: 4 active plans (Basic, Advanced, Elite, AI Trade), 6 FAQs in site settings, published performance models. No need to invent pricing or stats.
- Do not hardcode mock data to mask failures; fix root causes.
- Do not invent subscription prices, trading performance, or statistics.

## Open questions & assumptions

- Assumption: only `is_admin()` had its exec privilege broken; other functions (deposits, withdrawals, subscriptions, notifications) verified intact and scoped to authenticated users.
- Assumption: admin panel and member pages share the same read channels now fixed; no other RLS/function-permission regressions found.
- If other pages show loading failures, investigate the same pattern (RLS policy calling a function lacking exec privilege for the acting role).