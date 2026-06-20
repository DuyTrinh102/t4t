'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/core/auth'
import { db } from '@/core/db/client'
import { categories } from './schema'
import { createTransaction } from './queries'
import { CATEGORIES, type CategorySlug } from './catalog'

export async function addTransactionAction(input: {
  type: 'income' | 'expense'
  amount: number
  slug: CategorySlug
  note: string
}): Promise<{ ok: true }> {
  const session = await auth()
  const householdId = session?.user?.householdId
  const userId = session?.user?.id
  if (!householdId || !userId) redirect('/login')

  // Resolve categoryId: find the household's category where icon = input.slug
  const cat = await db.query.categories.findFirst({
    where: and(eq(categories.householdId, householdId), eq(categories.icon, input.slug)),
  })
  if (!cat) throw new Error('Danh mục không hợp lệ.')

  // Validate amount: must be a positive integer > 0
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('Số tiền không hợp lệ.')
  }

  // Note: trim + fallback to category label
  const note = input.note.trim() || CATEGORIES[input.slug].label

  const occurredAt = new Date()

  await createTransaction({
    householdId,
    categoryId: cat.id,
    paidByUserId: userId,
    type: input.type,
    amount: input.amount,
    note,
    occurredAt,
  })

  revalidatePath('/finance')
  return { ok: true }
}
