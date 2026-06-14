'use server'

import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { users, households, householdMembers } from '@/core/db/schema'
import { hashPassword } from '@/core/auth/password'
import { seedDefaultCategories } from '@/modules/finance/seed'

export async function registerAction(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').toLowerCase().trim()
  const password = String(formData.get('password') ?? '')
  const householdName =
    String(formData.get('householdName') ?? '').trim() || `Gia đình ${name}`

  if (!name || !email || password.length < 6) {
    throw new Error('Vui lòng nhập tên, email và mật khẩu (≥ 6 ký tự).')
  }

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) })
  if (existing) throw new Error('Email đã được sử dụng.')

  const passwordHash = await hashPassword(password)

  await db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({ name, email, passwordHash }).returning()
    const [household] = await tx.insert(households).values({ name: householdName }).returning()
    await tx
      .insert(householdMembers)
      .values({ householdId: household.id, userId: user.id, role: 'owner' })
    await seedDefaultCategories(tx, household.id)
  })

  redirect('/login?registered=1')
}
