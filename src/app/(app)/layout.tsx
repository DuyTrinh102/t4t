import { redirect } from 'next/navigation'
import { auth } from '@/core/auth'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div style={{ background: '#E9E6DF', minHeight: '100vh' }}>
      {children}
    </div>
  )
}
