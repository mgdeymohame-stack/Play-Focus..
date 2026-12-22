# Project memory

## Product intent & audience

- "Play Focus Photography App" — mobile-first app for a photography studio (Arabic-speaking audience; user communicates in Arabic).
- Core features: location management, session booking, QR-code customer registration, rewards program, payment tracking, admin dashboard.
- Customer-facing side now integrates studio-published content: offers (العروض) and notifications (الإشعارات) appear to clients, not just in the admin panel.

## Brand personality & voice

- Studio-focused, polished, production-quality feel (per `.bolt/prompt` global style directives).
- Arabic UI copy used throughout; admin-facing and customer-facing sections share consistent Arabic terminology (العروض، الإشعارات، المناسبات).

## Visual design & UX direction

- Mobile-first layout; customer home page uses scrollable offer carousel (image + price) and a top announcement bar for the latest notification.
- Dismissible notification banner: once closed, it does not reappear for the user (persisted dismiss behavior).
- Conditional rendering: offers section only renders when active offers exist; announcement bar only when a notification exists.
- Vite + React + Tailwind + lucide-react icons; `@/` path alias for imports (see `.bolt/prompt` for full global instructions).

## Decisions, constraints & rationale

- Features are consolidated into the single base version (no separate "add-ons" edition); offers/notifications are managed in the admin dashboard ("المحتوى" / "الإشعارات" tabs) and surface immediately on the customer home page.
- Database already contained events in booking, theme management, welcome permissions, and proximity alert — these are treated as part of the core version.
- Avoid installing extra UI/theme/icon packages unless required (per `.bolt/prompt`).
- Admin panel includes owner registration; keep auth details out of memory and in secure storage only.

## Open questions & assumptions

- Assumed all legacy add-on features are fully absorbed into the base app; no separate editions remain.
- Not yet confirmed: whether events (المناسبات) also need deeper customer-side surfacing beyond booking, or whether other admin-managed content should appear on the client home page (e.g., proximity alert, theme).
- Dismiss state for the notification bar: exact persistence mechanism (localStorage vs. DB) not explicitly confirmed — inferred to persist across sessions.