import type { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { eq } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { users, householdMembers } from '@/core/db/schema'
import { verifyPassword } from './password'

export const authConfig = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (creds) => {
        const email = String(creds?.email ?? '').toLowerCase().trim()
        const password = String(creds?.password ?? '')
        if (!email || !password) return null

        const user = await db.query.users.findFirst({ where: eq(users.email, email) })
        if (!user) return null

        const ok = await verifyPassword(password, user.passwordHash)
        if (!ok) return null

        const membership = await db.query.householdMembers.findFirst({
          where: eq(householdMembers.userId, user.id),
        })

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          householdId: membership?.householdId ?? null,
        }
      },
    }),
  ],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.userId = user.id
        token.householdId = (user as { householdId: string | null }).householdId
      }
      return token
    },
    session: ({ session, token }) => {
      if (session.user) {
        session.user.id = token.userId as string
        session.user.householdId = token.householdId as string | null
      }
      return session
    },
  },
} satisfies NextAuthConfig
