import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { users, households, householdMembers } from '@/core/db/schema'
import { categories } from './schema'
import { listRecentTransactions, monthlyTotals, createTransaction } from './queries'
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

  // Seed both transactions up front so each test is read-only and order-independent.
  await createTransaction({
    householdId,
    categoryId,
    paidByUserId: userId,
    type: 'expense',
    amount: 85000,
    note: 'Ăn trưa',
    occurredAt: new Date('2026-06-14T03:00:00Z'),
  })
  await createTransaction({
    householdId,
    categoryId: null,
    paidByUserId: userId,
    type: 'income',
    amount: 12000000,
    note: 'Lương',
    occurredAt: new Date('2026-06-10T03:00:00Z'),
  })
})

afterAll(async () => {
  await db.delete(households).where(eq(households.id, householdId))
  await db.delete(users).where(eq(users.id, userId))
})

describe('transactions queries', () => {
  it('liệt kê giao dịch theo household với danh mục và người chi', async () => {
    const list = await listRecentTransactions(householdId)
    expect(list.length).toBe(2)

    const lunch = list.find((t) => t.note === 'Ăn trưa')
    expect(lunch).toBeDefined()
    expect(lunch!.amount).toBe(85000)
    expect(lunch!.categoryName).toBe('Ăn uống')
    expect(lunch!.paidByName).toBe('Test')
  })

  it('tính tổng thu/chi trong tháng', async () => {
    const { start, end } = monthRange(new Date('2026-06-14T00:00:00Z'))
    const totals = await monthlyTotals(householdId, start, end)
    expect(totals.income).toBe(12000000)
    expect(totals.expense).toBe(85000)
    expect(totals.balance).toBe(12000000 - 85000)
  })
})
