'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/core/auth'
import { db } from '@/core/db/client'
import { categories } from '@/modules/finance/schema'
import { createTransaction } from '@/modules/finance/queries'
import { parseVND } from '@/core/money'

export async function createTransactionAction(formData: FormData) {
  const session = await auth()
  const householdId = session?.user?.householdId
  const userId = session?.user?.id
  if (!householdId || !userId) redirect('/login')

  const type = String(formData.get('type')) === 'income' ? 'income' : 'expense'
  const amount = parseVND(String(formData.get('amount') ?? ''))
  const categoryId = String(formData.get('categoryId') ?? '') || null
  const note = String(formData.get('note') ?? '').trim()

  // Guard against an invalid date string being stored.
  const occurredRaw = String(formData.get('occurredAt') ?? '')
  const occurredAt = occurredRaw ? new Date(occurredRaw) : new Date()
  if (Number.isNaN(occurredAt.getTime())) {
    throw new Error('Ngày không hợp lệ.')
  }

  // Ensure the chosen category belongs to this household (data isolation).
  if (categoryId) {
    const cat = await db.query.categories.findFirst({
      where: and(eq(categories.id, categoryId), eq(categories.householdId, householdId)),
    })
    if (!cat) throw new Error('Danh mục không hợp lệ.')
  }

  await createTransaction({ householdId, categoryId, paidByUserId: userId, type, amount, note, occurredAt })

  revalidatePath('/finance')
  redirect('/finance')
}
