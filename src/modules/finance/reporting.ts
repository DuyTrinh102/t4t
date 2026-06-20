import { CATEGORIES, EXPENSE_SLUGS, type CategorySlug } from './catalog'
import { START_BALANCE, MONTHLY_BUDGETS } from './config'

export type Tx = {
  id: string
  type: 'income' | 'expense'
  amount: number
  slug: CategorySlug
  note: string
  date: string // 'YYYY-MM-DD'
}

export function agg(tx: Tx[]): {
  exp: Record<CategorySlug, number>
  totExp: number
  totInc: number
  balance: number
} {
  const exp = Object.fromEntries(EXPENSE_SLUGS.map((s) => [s, 0])) as Record<CategorySlug, number>
  let totExp = 0
  let totInc = 0
  for (const t of tx) {
    if (t.type === 'expense') {
      totExp += t.amount
      if (t.slug in exp) exp[t.slug] += t.amount
    } else {
      totInc += t.amount
    }
  }
  const balance = START_BALANCE + totInc - totExp
  return { exp, totExp, totInc, balance }
}

export function topCategories(
  tx: Tx[],
  n = 4,
): Array<{ slug: CategorySlug; amount: number; pct: number }> {
  const { exp } = agg(tx)
  const sorted = EXPENSE_SLUGS.map((slug) => ({ slug, amount: exp[slug] }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, n)
  const maxAmount = sorted[0]?.amount ?? 0
  return sorted.map((x) => ({
    slug: x.slug,
    amount: x.amount,
    pct: maxAmount > 0 ? x.amount / maxAmount : 0,
  }))
}

export function legend(tx: Tx[]): Array<{ slug: CategorySlug; amount: number; pct: number }> {
  const { exp, totExp } = agg(tx)
  return EXPENSE_SLUGS.map((slug) => ({ slug, amount: exp[slug] }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .map((x) => ({
      slug: x.slug,
      amount: x.amount,
      pct: totExp > 0 ? Math.round((x.amount / totExp) * 100) : 0,
    }))
}

export function donutStops(
  tx: Tx[],
): Array<{ slug: CategorySlug; color: string; startDeg: number; endDeg: number }> {
  const { exp, totExp } = agg(tx)
  const sorted = EXPENSE_SLUGS.map((slug) => ({ slug, amount: exp[slug] }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  let current = 0
  return sorted.map(({ slug, amount }) => {
    const frac = totExp > 0 ? amount / totExp : 0
    const startDeg = current
    const endDeg = current + frac * 360
    current = endDeg
    return { slug, color: CATEGORIES[slug].color, startDeg, endDeg }
  })
}

export function historyGroups(
  tx: Tx[],
  filter: 'all' | 'expense' | 'income',
  today: string,
): Array<{
  date: string
  dateLabel: string
  items: Tx[]
  total: number
  totalKind: 'expense' | 'income'
}> {
  // Compute yesterday from today (parse YYYY-MM-DD, subtract 1 day, reformat)
  const [y, m, d] = today.split('-').map(Number)
  const yesterdayDate = new Date(Date.UTC(y, m - 1, d - 1))
  const yesterday = yesterdayDate.toISOString().slice(0, 10)

  function dateLabel(date: string): string {
    if (date === today) return 'Hôm nay'
    if (date === yesterday) return 'Hôm qua'
    const [, dm, dd] = date.split('-').map(Number)
    return `${dd} Th${dm}`
  }

  // Filter
  const filtered = filter === 'all' ? tx : tx.filter((t) => t.type === filter)

  // Sort by date desc then id desc
  const sorted = [...filtered].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date)
    return b.id.localeCompare(a.id)
  })

  // Group by date
  const byDate = new Map<string, Tx[]>()
  for (const t of sorted) {
    if (!byDate.has(t.date)) byDate.set(t.date, [])
    byDate.get(t.date)!.push(t)
  }

  return Array.from(byDate.entries()).map(([date, items]) => {
    const expTotal = items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const incTotal = items.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const totalKind: 'expense' | 'income' = expTotal > 0 ? 'expense' : 'income'
    const total = expTotal > 0 ? expTotal : incTotal
    return { date, dateLabel: dateLabel(date), items, total, totalKind }
  })
}

export function budgetItems(tx: Tx[]): Array<{
  slug: CategorySlug
  spent: number
  limit: number
  realPct: number
  over: boolean
}> {
  const { exp } = agg(tx)
  return EXPENSE_SLUGS.filter((slug) => slug in MONTHLY_BUDGETS).map((slug) => {
    const spent = exp[slug]
    const limit = MONTHLY_BUDGETS[slug]!
    const realPct = (spent / limit) * 100
    return { slug, spent, limit, realPct, over: realPct > 100 }
  })
}

export function kpis(tx: Tx[]): {
  totInc: number
  totExp: number
  net: number
  balance: number
} {
  const { totInc, totExp, balance } = agg(tx)
  return { totInc, totExp, net: totInc - totExp, balance }
}
