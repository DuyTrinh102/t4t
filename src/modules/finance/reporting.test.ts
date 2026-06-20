import { describe, it, expect } from 'vitest'
import { agg, topCategories, legend, donutStops, historyGroups, budgetItems, kpis } from './reporting'
import type { Tx } from './reporting'

// Fixed fixture for tests
const TODAY = '2026-06-20'
const YESTERDAY = '2026-06-19'

const TX: Tx[] = [
  { id: '1', type: 'expense', amount: 500_000, slug: 'food', note: 'lunch', date: TODAY },
  { id: '2', type: 'expense', amount: 300_000, slug: 'food', note: 'dinner', date: TODAY },
  { id: '3', type: 'expense', amount: 200_000, slug: 'transport', note: 'taxi', date: YESTERDAY },
  { id: '4', type: 'income', amount: 10_000_000, slug: 'salary', note: 'monthly', date: YESTERDAY },
  { id: '5', type: 'expense', amount: 1_000_000, slug: 'shopping', note: 'shirt', date: '2026-06-15' },
]

describe('agg', () => {
  it('sums income and expense totals', () => {
    const result = agg(TX)
    expect(result.totInc).toBe(10_000_000)
    expect(result.totExp).toBe(2_000_000)  // 500k + 300k + 200k + 1000k
  })
  it('computes balance as startBalance + totInc - totExp', () => {
    const result = agg(TX)
    expect(result.balance).toBe(18_500_000 + 10_000_000 - 2_000_000)
  })
  it('sums per expense-category', () => {
    const result = agg(TX)
    expect(result.exp.food).toBe(800_000)
    expect(result.exp.transport).toBe(200_000)
    expect(result.exp.shopping).toBe(1_000_000)
    expect(result.exp.bills).toBe(0)
    expect(result.exp.fun).toBe(0)
    expect(result.exp.health).toBe(0)
  })
  it('income slugs do not appear in exp', () => {
    const result = agg(TX)
    expect('salary' in result.exp).toBe(false)
    expect('other' in result.exp).toBe(false)
  })
})

describe('topCategories', () => {
  it('returns top n expense categories sorted desc by amount', () => {
    const top = topCategories(TX, 2)
    expect(top[0].slug).toBe('shopping')
    expect(top[0].amount).toBe(1_000_000)
    expect(top[1].slug).toBe('food')
    expect(top[1].amount).toBe(800_000)
    expect(top.length).toBe(2)
  })
  it('pct of top category is 1.0', () => {
    const top = topCategories(TX, 4)
    expect(top[0].pct).toBe(1)
  })
  it('handles empty tx', () => {
    const top = topCategories([], 4)
    expect(top).toEqual([])
  })
})

describe('legend', () => {
  it('includes only expense cats with spend > 0', () => {
    const l = legend(TX)
    const slugs = l.map((x) => x.slug)
    expect(slugs).toContain('food')
    expect(slugs).toContain('transport')
    expect(slugs).toContain('shopping')
    expect(slugs).not.toContain('bills')
    expect(slugs).not.toContain('salary')
  })
  it('pct sums to 100 (rounded ints may drift by rounding, allow 1 off)', () => {
    const l = legend(TX)
    const sum = l.reduce((s, x) => s + x.pct, 0)
    expect(sum).toBeGreaterThan(98)
    expect(sum).toBeLessThanOrEqual(100)
  })
  it('sorted desc by amount', () => {
    const l = legend(TX)
    expect(l[0].slug).toBe('shopping')
    expect(l[1].slug).toBe('food')
    expect(l[2].slug).toBe('transport')
  })
})

describe('historyGroups', () => {
  it('groups by date and labels today/yesterday', () => {
    const groups = historyGroups(TX, 'all', TODAY)
    const labels = groups.map((g) => g.dateLabel)
    expect(labels).toContain('Hôm nay')
    expect(labels).toContain('Hôm qua')
  })
  it('labels other dates as "D ThM"', () => {
    const groups = historyGroups(TX, 'all', TODAY)
    const other = groups.find((g) => g.date === '2026-06-15')
    expect(other?.dateLabel).toBe('15 Th6')
  })
  it('filters by expense', () => {
    const groups = historyGroups(TX, 'expense', TODAY)
    const allExpense = groups.every((g) => g.items.every((t) => t.type === 'expense'))
    expect(allExpense).toBe(true)
  })
  it('filters by income', () => {
    const groups = historyGroups(TX, 'income', TODAY)
    const allIncome = groups.every((g) => g.items.every((t) => t.type === 'income'))
    expect(allIncome).toBe(true)
  })
  it('computes total for a date group (expense sum if any expense, else income)', () => {
    const groups = historyGroups(TX, 'all', TODAY)
    const todayGroup = groups.find((g) => g.date === TODAY)!
    expect(todayGroup.total).toBe(800_000) // both items are expense
    const yestGroup = groups.find((g) => g.date === YESTERDAY)!
    // yesterday has 1 expense (200k) and 1 income (10M) → expense present → total = 200k
    expect(yestGroup.total).toBe(200_000)
  })
})

describe('budgetItems', () => {
  it('includes expense slugs that have a budget', () => {
    const items = budgetItems(TX)
    const slugs = items.map((i) => i.slug)
    expect(slugs).toContain('food')
    expect(slugs).toContain('transport')
    expect(slugs).toContain('shopping')
    expect(slugs).toContain('bills')
    expect(slugs).toContain('fun')
    expect(slugs).toContain('health')
  })
  it('sets over flag when spent > limit', () => {
    // food: 800k spent, budget 4M → not over
    const items = budgetItems(TX)
    const food = items.find((i) => i.slug === 'food')!
    expect(food.over).toBe(false)
    expect(food.spent).toBe(800_000)
    expect(food.limit).toBe(4_000_000)
  })
  it('sets over=true when spent > limit', () => {
    // Create tx with shopping way over budget (budget 2.5M, spent 3M)
    const overTx: Tx[] = [
      { id: '99', type: 'expense', amount: 3_000_000, slug: 'shopping', note: 'laptop', date: TODAY },
    ]
    const items = budgetItems(overTx)
    const shopping = items.find((i) => i.slug === 'shopping')!
    expect(shopping.over).toBe(true)
    expect(shopping.realPct).toBeGreaterThan(100)
  })
})

describe('kpis', () => {
  it('returns totInc, totExp, net, balance', () => {
    const k = kpis(TX)
    expect(k.totInc).toBe(10_000_000)
    expect(k.totExp).toBe(2_000_000)
    expect(k.net).toBe(8_000_000)
    expect(k.balance).toBe(18_500_000 + 8_000_000)
  })
})
