'use server'

import { signIn } from '@/core/auth'

export async function loginAction(formData: FormData) {
  await signIn('credentials', {
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
    redirectTo: '/finance',
  })
}
