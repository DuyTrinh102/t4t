import { redirect } from 'next/navigation'
import { auth } from '@/core/auth'

export default async function Home() {
  const session = await auth()
  redirect(session?.user ? '/finance' : '/login')
}
