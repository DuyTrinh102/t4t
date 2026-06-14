import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { users, households, householdMembers } from '@/core/db/schema'
import { categories } from './schema'
import { createTransaction, listRecentTransactions, monthlyTotals } from './queries'
import { monthRange } from '@/core/date'

let householdId: string
let userId: string
let categoryId: string

beforeAll(async () => {
  const [u] = await db
    .insert(users)
    .values({ name: 'Test', email: `t-${Date.now()}@example.com`, passwordHash: 'x' })
    .returning()
  userId = u.id
  const [h] = await db.insert(households).values({ name: 'Test Home' }).returning()
  householdId = h.id
  await db.insert(householdMembers).values({ householdId, userId, role: 'owner' })
  const [c] = await db
    .insert(categories)
    .values({ householdId, name: 'Ăn uống', type: 'expense', icon: '🍜', color: '#f00' })
    .returning()
  categoryId = c.id
})

afterAll(async () => {
  await db.delete(households).where(eq(households.id, householdId))
  await db.delete(users).where(eq(users.id, userId))
})

describe('transactions queries', () => {
  it('tạo và liệt kê giao dịch theo household', async () => {
    await createTransaction({
      householdId,
      categoryId,
      paidByUserId: userId,
      type: 'expense',
      amount: 85000,
      note: 'Ăn trưa',
      occurredAt: new Date('2026-06-14T03:00:00Z'),
    })

    const list = await listRecentTransactions(householdId)
    expect(list.length).toBe(1)
    expect(list[0].amount).toBe(85000)
    expect(list[0].categoryName).toBe('Ăn uống')
    expect(list[0].paidByName).toBe('Test')
  })

  it('tính tổng thu/chi trong tháng', async () => {
    await createTransaction({
      householdId,
      categoryId: null,
      paidByUserId: userId,
      type: 'income',
      amount: 12000000,
      note: 'Lương',
      occurredAt: new Date('2026-06-10T03:00:00Z'),
    })

    const { start, end } = monthRange(new Date('2026-06-14T00:00:00Z'))
    const totals = await monthlyTotals(householdId, start, end)
    expect(totals.income).toBe(12000000)
    expect(totals.expense).toBe(85000)
    expect(totals.balance).toBe(12000000 - 85000)
  })
})
