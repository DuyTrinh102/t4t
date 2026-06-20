import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { transactions, categories } from './schema'
import { users } from '@/core/db/schema/core'
import { EXPENSE_SLUGS, INCOME_SLUGS, type CategorySlug } from './catalog'

const VALID_SLUGS = new Set<string>([...EXPENSE_SLUGS, ...INCOME_SLUGS])

export type NewTransactionInput = {
  householdId: string
  categoryId: string | null
  paidByUserId: string
  type: 'income' | 'expense'
  amount: number
  note: string
  occurredAt: Date
}

export async function createTransaction(input: NewTransactionInput) {
  const [row] = await db.insert(transactions).values(input).returning()
  return row
}

export async function listRecentTransactions(householdId: string, limit = 30) {
  return db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      paidByName: users.name,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(users, eq(transactions.paidByUserId, users.id))
    .where(eq(transactions.householdId, householdId))
    .orderBy(desc(transactions.occurredAt))
    .limit(limit)
}

export async function monthlyTotals(householdId: string, start: Date, end: Date) {
  const rows = await db
    .select({ type: transactions.type, amount: transactions.amount })
    .from(transactions)
    .where(
      and(
        eq(transactions.householdId, householdId),
        gte(transactions.occurredAt, start),
        lte(transactions.occurredAt, end),
      ),
    )

  let income = 0
  let expense = 0
  for (const r of rows) {
    if (r.type === 'income') income += r.amount
    else expense += r.amount
  }
  return { income, expense, balance: income - expense }
}

export async function listCategories(householdId: string) {
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.householdId, householdId), eq(categories.archived, false)))
}

export async function listAllTransactionsForApp(householdId: string): Promise<Array<{
  id: string
  type: 'income' | 'expense'
  amount: number
  slug: CategorySlug
  note: string
  date: string
}>> {
  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
      categoryIcon: categories.icon,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(transactions.householdId, householdId))
    .orderBy(desc(transactions.occurredAt), desc(transactions.id))

  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    note: r.note,
    slug: (VALID_SLUGS.has(r.categoryIcon ?? '') ? r.categoryIcon : 'other') as CategorySlug,
    date: r.occurredAt.toISOString().slice(0, 10),
  }))
}
