# Implement "Quản lý chi tiêu" design into the app

Source: claude.ai/design project `e05bbf4f-ebcc-4324-bb5e-58a27dc31926`, file `Quản lý chi tiêu.dc.html`.
Reference copy saved next to this file: `quan-ly-chi-tieu.reference.html`.

The source is a claude.ai "Design Compiler" prototype: a single `DCLogic` React-ish class with
`{{ }}` bindings, `sc-if`/`sc-for`, and a custom runtime. We port its **look + behavior** into the
real Next.js 16 app, wiring transactions + add to the Plan-1 Postgres/Drizzle backend.

## Faithful-scope rule
The prototype derives all aggregates from its `tx` list plus STATIC config. We mirror that:
- **Real (DB):** the transaction list and adding a transaction.
- **Config constants (faithful to the design, not DB):** per-category monthly `budgets`,
  savings `goals`, prior-5-months `trend`, and `startBalance` (18,500,000).
- Everything else (balance, income/expense, top categories, donut, legend, current-month trend
  bar, history groups, KPIs, budget bars) is DERIVED from the real transactions + config.

## Design tokens
- Font: **Be Vietnam Pro** (400/500/600/700) via `next/font/google`.
- Background page `#E9E6DF`; app surface `#F6F4EF`; cards `#fff` radius 18–26px, shadow `0 2px 10px rgba(35,33,28,.04)`.
- Primary green `oklch(0.46 0.10 158)`; gradients `oklch(0.52 0.11 156)→oklch(0.44 0.10 160)`.
- Text: `#23211C` (strong), `#33312B`, `#6B675F`, `#9A958B`, `#A8A296` (muted).
- Numbers use `font-variant-numeric: tabular-nums`.

## Category catalog (slug → label, color, icon svg path)
expense order: food, transport, shopping, bills, fun, health · income: salary, other
```
food      Ăn uống   oklch(0.64 0.11 145)  M7 2v8M9.2 2v8M5 2v4a2 2 0 0 0 4.2 0M16.5 2c-1.6 0-2.4 2.4-2.4 5.6 0 .9.7 1.5 2.4 1.5v6.9
transport Di chuyển oklch(0.60 0.10 240)  M6 5.5h12a1 1 0 0 1 1 1V14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a1 1 0 0 1 1-1zM5.5 11h13M8.5 16v2M15.5 16v2
shopping  Mua sắm   oklch(0.62 0.12 348)  M6.5 8h11l-.9 9.6a1 1 0 0 1-1 .9H8.4a1 1 0 0 1-1-.9L6.5 8zM9.2 8V6.2a2.8 2.8 0 0 1 5.6 0V8
bills     Hóa đơn   oklch(0.68 0.10 80)   M7 4h8a1 1 0 0 1 1 1v14l-2.2-1.3-2 1.3-2-1.3L7.6 19 6 19.9V5a1 1 0 0 1 1-1zM9.2 8h5.6M9.2 11.2h5.6M9.2 14.4h3.4
fun       Giải trí  oklch(0.58 0.11 300)  M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM10.2 8.6l5 3.4-5 3.4z
health    Sức khỏe  oklch(0.63 0.12 25)   M12 4.5v15M4.5 12h15
salary    Lương     oklch(0.52 0.11 156)  M4.5 7.5h15v9h-15zM12 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4M7.5 7.5v9M16.5 7.5v9
other     Thu khác  oklch(0.62 0.08 205)  M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z
```

## Config constants
- `startBalance = 18_500_000`
- `budgets`: food 4_000_000, transport 1_500_000, shopping 2_500_000, bills 3_000_000, fun 1_500_000, health 1_000_000
- `trendPrev` (months before current): T1 9_200_000, T2 8_100_000, T3 10_500_000, T4 7_600_000, T5 9_800_000
- `goals`: {Du lịch Đà Nẵng, 15_000_000, saved 9_200_000, "Còn ~2 tháng", key fun}, {Quỹ khẩn cấp, 50_000_000, saved 32_000_000, "Đang đi đúng hướng", health}, {MacBook mới, 35_000_000, saved 11_000_000, "Còn ~7 tháng", shopping}

## Money helpers (extend src/core/money.ts)
- `formatVND(n)` exists → "85.000 ₫".
- add `fmtPlain(n)` = `Math.round(n).toLocaleString('vi-VN')`.
- add `fmtTr(n)` = n≥1e6 ? `(Math.round(n/1e5)/10)`.replace('.',',')+' tr' : `Math.round(n/1000)+'k'`.

## Aggregation (pure functions, src/modules/finance/reporting.ts, unit-tested)
`agg(tx)` → `{ exp: Record<slug,number>, totExp, totInc, balance: startBalance+totInc-totExp }`
plus helpers for topCats, legend (sorted desc, pct of totExp), donut conic stops, history groups
(by date, today/yesterday labels), budgetItems (spent/limit/over%), KPIs. Keep these pure (take
`tx[]`) so they unit-test without a DB.

## Category ↔ DB mapping (no schema change)
Categories table columns: `name` (Vietnamese label), `icon` (repurpose to store the **slug**, e.g.
`food`), `color` (store the oklch string), `type`. Update `seed.ts` to seed the 8 design categories
this way. The transaction join already returns `categoryIcon` → that is the slug the UI renders from
the catalog. The add server action resolves the chosen slug → the household's category row
(`where householdId AND icon=slug`) → `categoryId`.

## UI architecture (Next.js)
- `/finance/page.tsx` (server): `auth()`, load household categories + all transactions, map to
  `{id,type,amount,slug,note,date}`, render `<FinanceApp tx=… />` (client).
- `<FinanceApp>` (client, `src/modules/finance/ui/finance-app.tsx`): holds `screen`
  (home/history/reports/budget), `filter`, `modal`, `draft`; renders all four screens + bottom tab
  bar + Add modal (category chips + numpad). Save → server action `addTransactionAction(draft)` →
  `router.refresh()` and switch to history. Mirrors the prototype's component logic.
- Presentational pieces: `CategoryChip` (svg path from catalog), `Donut` (conic-gradient + radial
  mask), `TrendBars`, budget/goal bars. Entry/`pop`/`fadeUp` animations optional.
- Responsive: phone column centered (max-width ~440px) at all sizes; the **Reports** screen expands
  to the web KPI dashboard layout at `lg+` (4 KPIs, donut + trend, budget table + recent) per the
  web half of the design.
- Sign-out: small affordance on the Home greeting row (the design has no logout; add a discreet one).

## Verify
- `npx tsc --noEmit`, unit tests for money + reporting, `npm run build`.
- Runtime (logged-in) render needs Postgres up (host port 5433) — Docker currently down on the
  machine; note runtime check as pending if Docker can't start.
