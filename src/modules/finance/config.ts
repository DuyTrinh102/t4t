import type { CategorySlug } from './catalog'

export const START_BALANCE = 18_500_000

export const MONTHLY_BUDGETS: Partial<Record<CategorySlug, number>> = {
  food: 4_000_000,
  transport: 1_500_000,
  shopping: 2_500_000,
  bills: 3_000_000,
  fun: 1_500_000,
  health: 1_000_000,
}

export const TREND_PREV = [
  { label: 'T1', v: 9_200_000 },
  { label: 'T2', v: 8_100_000 },
  { label: 'T3', v: 10_500_000 },
  { label: 'T4', v: 7_600_000 },
  { label: 'T5', v: 9_800_000 },
]

export const GOALS: Array<{
  name: string
  target: number
  saved: number
  eta: string
  slug: CategorySlug
}> = [
  { name: 'Du lịch Đà Nẵng', target: 15_000_000, saved: 9_200_000, eta: 'Còn ~2 tháng', slug: 'fun' },
  { name: 'Quỹ khẩn cấp', target: 50_000_000, saved: 32_000_000, eta: 'Đang đi đúng hướng', slug: 'health' },
  { name: 'MacBook mới', target: 35_000_000, saved: 11_000_000, eta: 'Còn ~7 tháng', slug: 'shopping' },
]
