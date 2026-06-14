'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { auth } from '@/core/auth'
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
  const occurredRaw = String(formData.get('occurredAt') ?? '')
  const occurredAt = occurredRaw ? new Date(occurredRaw) : new Date()

  await createTransaction({ householdId, categoryId, paidByUserId: userId, type, amount, note, occurredAt })

  revalidatePath('/finance')
  redirect('/finance')
}
