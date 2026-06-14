# Plan 1 — Nền tảng & Sổ giao dịch (Module Thu-Chi) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng nền tảng web gia đình và một sổ thu-chi chung chạy được: đăng ký/đăng nhập, tạo gia đình, thêm và xem giao dịch theo danh mục.

**Architecture:** Next.js 15 (App Router, TypeScript) full-stack. Postgres chạy trong Docker ở local; truy cập qua Drizzle ORM. Auth.js (Credentials, JWT session) giữ `userId` + `householdId`. Mọi truy vấn lọc theo `householdId`. Logic thuần (tiền, ngày, mật khẩu) tách riêng + test trước (TDD); truy vấn DB có integration test trên Postgres thật.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM + postgres-js, Auth.js v5 (`next-auth@beta`), bcryptjs, Vitest, Docker Compose (Postgres 16), npm.

**Lưu ý phạm vi & quyết định:**
- shadcn/ui (nêu trong spec) **hoãn** sang plan sau — Plan 1 dùng Tailwind thuần cho thành phần UI để giữ các bước cài đặt tất định (không có prompt tương tác). Đây là quyết định YAGNI có chủ đích.
- Mời thành viên (`household_invites`) **hoãn** sang Plan 4. Plan 1: người đăng ký đầu tiên tạo household và là owner; app dùng được với một household.
- Ngân sách / định kỳ / báo cáo: Plan 2-4.

**Trước khi bắt đầu:** tạo nhánh làm việc.
```bash
git checkout -b feat/finance-foundation
```

---

### Task 1: Scaffold Next.js + cấu hình nền

**Files:**
- Create: toàn bộ scaffold Next.js (`package.json`, `tsconfig.json`, `next.config.ts`, `src/app/...`, `postcss.config.mjs`, `src/app/globals.css`)
- Modify: `.gitignore` (gộp lại các mục đã có)

- [ ] **Step 1: Scaffold dự án**

Chạy trong thư mục gốc dự án (đã có `.git`, `docs/`, `.gitignore`):
```bash
npx create-next-app@latest . --ts --tailwind --app --src-dir --import-alias "@/*" --no-eslint --use-npm --no-turbopack --yes
```
Nếu CLI báo trùng file: nó được phép giữ `.git`, `.gitignore`, `docs/`. Nếu nó hỏi ghi đè `.gitignore`, chọn không; ta gộp ở Step 2.

- [ ] **Step 2: Khôi phục các mục .gitignore của ta**

Mở `.gitignore`, đảm bảo có các dòng sau (thêm nếu thiếu):
```gitignore
.superpowers/
node_modules/
.next/
out/
build/
.env
.env.local
.env*.local
*.log
.DS_Store
Thumbs.db
```

- [ ] **Step 3: Cài dependencies runtime + dev**

```bash
npm install drizzle-orm postgres next-auth@beta bcryptjs
npm install -D drizzle-kit tsx vitest @types/bcryptjs dotenv
```

- [ ] **Step 4: Thêm scripts vào `package.json`**

Trong `package.json`, đặt khối `"scripts"` thành:
```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 5: Chạy thử dev server để xác nhận scaffold ổn**

Run: `npm run dev`
Expected: server khởi động tại `http://localhost:3000`, không lỗi biên dịch. Dừng bằng Ctrl+C.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Tailwind and tooling"
```

---

### Task 2: Docker Compose (Postgres + app dev) + env

**Files:**
- Create: `docker-compose.yml`
- Create: `Dockerfile.dev`
- Create: `.env.example`
- Create: `.env.local` (không commit)

- [ ] **Step 1: Tạo `Dockerfile.dev`**

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
```

- [ ] **Step 2: Tạo `docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: t4t
      POSTGRES_PASSWORD: t4t
      POSTGRES_DB: t4t
    ports:
      - "5432:5432"
    volumes:
      - t4t_db:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U t4t"]
      interval: 5s
      timeout: 3s
      retries: 10

  app:
    build:
      context: .
      dockerfile: Dockerfile.dev
    command: sh -c "npm run db:migrate && npm run dev"
    environment:
      DATABASE_URL: postgres://t4t:t4t@db:5432/t4t
      AUTH_SECRET: dev-secret-change-me
      AUTH_TRUST_HOST: "true"
    ports:
      - "3000:3000"
    volumes:
      - ./:/app
      - t4t_node_modules:/app/node_modules
    depends_on:
      db:
        condition: service_healthy

volumes:
  t4t_db:
  t4t_node_modules:
```

- [ ] **Step 3: Tạo `.env.example`**

```dotenv
# Postgres local (qua docker-compose) hoặc Neon ở production
DATABASE_URL=postgres://t4t:t4t@localhost:5432/t4t
# Sinh bằng: npx auth secret  (hoặc openssl rand -base64 32)
AUTH_SECRET=change-me
AUTH_TRUST_HOST=true
```

- [ ] **Step 4: Tạo `.env.local` để chạy app trên host (kết nối db trong Docker)**

```dotenv
DATABASE_URL=postgres://t4t:t4t@localhost:5432/t4t
AUTH_SECRET=dev-secret-change-me
AUTH_TRUST_HOST=true
```

- [ ] **Step 5: Khởi động Postgres và xác nhận**

Run: `docker compose up -d db`
Then: `docker compose ps`
Expected: dịch vụ `db` trạng thái `healthy` (chờ vài giây). Postgres lắng nghe ở `localhost:5432`.

- [ ] **Step 6: Commit**

```bash
git add docker-compose.yml Dockerfile.dev .env.example
git commit -m "chore: add docker-compose for local Postgres and dev app"
```

---

### Task 3: Drizzle — schema core + finance, client, migration đầu tiên

**Files:**
- Create: `drizzle.config.ts`
- Create: `src/core/db/schema/core.ts`
- Create: `src/modules/finance/schema.ts`
- Create: `src/core/db/schema/index.ts`
- Create: `src/core/db/client.ts`

- [ ] **Step 1: Tạo `drizzle.config.ts`**

```ts
import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/core/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
})
```

- [ ] **Step 2: Tạo `src/core/db/schema/core.ts`**

```ts
import { pgTable, uuid, text, timestamp, pgEnum, unique } from 'drizzle-orm/pg-core'

export const memberRole = pgEnum('member_role', ['owner', 'member'])

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const households = pgTable('households', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  currency: text('currency').notNull().default('VND'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const householdMembers = pgTable(
  'household_members',
  {
    householdId: uuid('household_id')
      .notNull()
      .references(() => households.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: memberRole('role').notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ memberUnique: unique().on(t.householdId, t.userId) }),
)
```

- [ ] **Step 3: Tạo `src/modules/finance/schema.ts`**

```ts
import { pgTable, uuid, text, timestamp, bigint, pgEnum, boolean } from 'drizzle-orm/pg-core'
import { households, users } from '@/core/db/schema/core'

export const txType = pgEnum('tx_type', ['income', 'expense'])

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  householdId: uuid('household_id')
    .notNull()
    .references(() => households.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: txType('type').notNull(),
  icon: text('icon').notNull().default('💸'),
  color: text('color').notNull().default('#888888'),
  archived: boolean('archived').notNull().default(false),
})

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  householdId: uuid('household_id')
    .notNull()
    .references(() => households.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').references(() => categories.id),
  paidByUserId: uuid('paid_by_user_id')
    .notNull()
    .references(() => users.id),
  type: txType('type').notNull(),
  // VND lưu số nguyên (đồng); bigint mode 'number' an toàn tới 2^53
  amount: bigint('amount', { mode: 'number' }).notNull(),
  note: text('note').notNull().default(''),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
```

- [ ] **Step 4: Tạo `src/core/db/schema/index.ts`**

```ts
export * from './core'
export * from '@/modules/finance/schema'
```

- [ ] **Step 5: Tạo `src/core/db/client.ts`**

```ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const client = postgres(process.env.DATABASE_URL!)
export const db = drizzle(client, { schema })
export type DB = typeof db
```

- [ ] **Step 6: Sinh migration**

Run: `npm run db:generate`
Expected: tạo file SQL trong `drizzle/` (vd `0000_*.sql`) chứa các bảng `users`, `households`, `household_members`, `categories`, `transactions` và enum.

- [ ] **Step 7: Áp migration vào DB (db đang chạy ở Task 2)**

Run: `npm run db:migrate`
Expected: in ra migration đã áp, không lỗi.

- [ ] **Step 8: Xác nhận bảng tồn tại**

Run: `docker compose exec db psql -U t4t -d t4t -c "\dt"`
Expected: liệt kê các bảng `users`, `households`, `household_members`, `categories`, `transactions`.

- [ ] **Step 9: Commit**

```bash
git add drizzle.config.ts src/core/db src/modules/finance/schema.ts drizzle/
git commit -m "feat(db): core + finance schema with first migration"
```

---

### Task 4: `money.ts` — định dạng/parse VND (TDD)

**Files:**
- Create: `src/core/money.ts`
- Test: `src/core/money.test.ts`
- Create: `vitest.config.ts`

- [ ] **Step 1: Tạo `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: { environment: 'node' },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
```

- [ ] **Step 2: Viết test thất bại `src/core/money.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { formatVND, parseVND } from './money'

// chuẩn hoá mọi khoảng trắng (Intl dùng U+00A0) về dấu cách thường
const norm = (s: string) => s.replace(/\s/g, ' ')

describe('formatVND', () => {
  it('định dạng số nguyên đồng theo kiểu VN', () => {
    expect(norm(formatVND(85000))).toBe('85.000 ₫')
    expect(norm(formatVND(12000000))).toBe('12.000.000 ₫')
    expect(norm(formatVND(0))).toBe('0 ₫')
  })
})

describe('parseVND', () => {
  it('bỏ ký tự không phải số và trả về số nguyên', () => {
    expect(parseVND('85.000 ₫')).toBe(85000)
    expect(parseVND('1.000.000')).toBe(1000000)
    expect(parseVND('  250000  ')).toBe(250000)
  })
  it('ném lỗi khi không có chữ số', () => {
    expect(() => parseVND('abc')).toThrow()
    expect(() => parseVND('')).toThrow()
  })
})
```

- [ ] **Step 3: Chạy test để xác nhận FAIL**

Run: `npm test -- money`
Expected: FAIL — `formatVND`/`parseVND` chưa tồn tại.

- [ ] **Step 4: Viết `src/core/money.ts`**

```ts
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export function formatVND(amount: number): string {
  return vnd.format(amount)
}

export function parseVND(input: string): number {
  const digits = input.replace(/[^\d-]/g, '')
  if (digits === '' || digits === '-') {
    throw new Error(`Số tiền không hợp lệ: "${input}"`)
  }
  return parseInt(digits, 10)
}
```

- [ ] **Step 5: Chạy test để xác nhận PASS**

Run: `npm test -- money`
Expected: PASS toàn bộ.

- [ ] **Step 6: Commit**

```bash
git add src/core/money.ts src/core/money.test.ts vitest.config.ts
git commit -m "feat(core): money format/parse for VND (TDD)"
```

---

### Task 5: `date.ts` — khoảng tháng (TDD)

**Files:**
- Create: `src/core/date.ts`
- Test: `src/core/date.test.ts`

- [ ] **Step 1: Viết test thất bại `src/core/date.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { monthRange } from './date'

describe('monthRange', () => {
  it('trả về đầu và cuối tháng chứa ngày cho trước', () => {
    const { start, end } = monthRange(new Date('2026-06-14T10:00:00Z'))
    expect(start.toISOString()).toBe('2026-06-01T00:00:00.000Z')
    // cuối tháng = ngay trước 00:00 ngày 1 tháng sau
    expect(end.toISOString()).toBe('2026-06-30T23:59:59.999Z')
  })
})
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npm test -- date`
Expected: FAIL — `monthRange` chưa tồn tại.

- [ ] **Step 3: Viết `src/core/date.ts`**

```ts
export function monthRange(d: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0))
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0, 0))
  end.setUTCMilliseconds(-1)
  return { start, end }
}
```

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npm test -- date`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/date.ts src/core/date.test.ts
git commit -m "feat(core): monthRange helper (TDD)"
```

---

### Task 6: `password.ts` — băm/kiểm mật khẩu (TDD)

**Files:**
- Create: `src/core/auth/password.ts`
- Test: `src/core/auth/password.test.ts`

- [ ] **Step 1: Viết test thất bại `src/core/auth/password.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from './password'

describe('password', () => {
  it('verify đúng với mật khẩu khớp và sai khi không khớp', async () => {
    const hash = await hashPassword('matkhau123')
    expect(hash).not.toBe('matkhau123')
    expect(await verifyPassword('matkhau123', hash)).toBe(true)
    expect(await verifyPassword('sai', hash)).toBe(false)
  })
})
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npm test -- password`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `src/core/auth/password.ts`**

```ts
import bcrypt from 'bcryptjs'

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}
```

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npm test -- password`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/auth/password.ts src/core/auth/password.test.ts
git commit -m "feat(auth): password hashing helpers (TDD)"
```

---

### Task 7: Auth.js — cấu hình, route, kiểu session

**Files:**
- Create: `src/core/auth/config.ts`
- Create: `src/core/auth/index.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/types/next-auth.d.ts`

- [ ] **Step 1: Tạo `src/core/auth/config.ts`**

```ts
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
```

- [ ] **Step 2: Tạo `src/core/auth/index.ts`**

```ts
import NextAuth from 'next-auth'
import { authConfig } from './config'

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)
```

- [ ] **Step 3: Tạo route `src/app/api/auth/[...nextauth]/route.ts`**

```ts
import { handlers } from '@/core/auth'

export const { GET, POST } = handlers
```

- [ ] **Step 4: Mở rộng kiểu `src/types/next-auth.d.ts`**

```ts
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      householdId: string | null
      name?: string | null
      email?: string | null
    }
  }
  interface User {
    householdId?: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
    householdId?: string | null
  }
}
```

- [ ] **Step 5: Đảm bảo `tsconfig.json` nạp file kiểu**

Mở `tsconfig.json`, xác nhận mảng `"include"` chứa `"**/*.ts"` (create-next-app mặc định có `"next-env.d.ts", "**/*.ts", "**/*.tsx"`). Nếu chưa có `**/*.ts`, thêm vào.

- [ ] **Step 6: Kiểm tra biên dịch kiểu**

Run: `npx tsc --noEmit`
Expected: không lỗi liên quan tới auth/session.

- [ ] **Step 7: Commit**

```bash
git add src/core/auth/config.ts src/core/auth/index.ts "src/app/api/auth/[...nextauth]/route.ts" src/types/next-auth.d.ts
git commit -m "feat(auth): Auth.js credentials config with household in session"
```

---

### Task 8: Seed danh mục mặc định khi tạo gia đình

**Files:**
- Create: `src/modules/finance/seed.ts`

- [ ] **Step 1: Tạo `src/modules/finance/seed.ts`**

```ts
import type { PgTransaction } from 'drizzle-orm/pg-core'
import { categories } from './schema'
import { db } from '@/core/db/client'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

const DEFAULTS: Array<{ name: string; type: 'income' | 'expense'; icon: string; color: string }> = [
  { name: 'Ăn uống', type: 'expense', icon: '🍜', color: '#ff6b6b' },
  { name: 'Đi lại', type: 'expense', icon: '⛽', color: '#4c8dff' },
  { name: 'Hóa đơn', type: 'expense', icon: '💡', color: '#ffb454' },
  { name: 'Mua sắm', type: 'expense', icon: '🛒', color: '#a78bfa' },
  { name: 'Sức khỏe', type: 'expense', icon: '🏥', color: '#f472b6' },
  { name: 'Khác', type: 'expense', icon: '💸', color: '#888888' },
  { name: 'Lương', type: 'income', icon: '💰', color: '#3ec46d' },
  { name: 'Thu khác', type: 'income', icon: '🎁', color: '#22d3ee' },
]

export async function seedDefaultCategories(tx: Tx | typeof db, householdId: string) {
  await tx.insert(categories).values(DEFAULTS.map((c) => ({ ...c, householdId })))
}
```

> Ghi chú: `PgTransaction` import chỉ để minh hoạ kiểu; biến `Tx` suy ra từ `db.transaction` nên không cần dùng trực tiếp. Nếu lint cảnh báo import thừa, xóa dòng `import type { PgTransaction } ...`.

- [ ] **Step 2: Kiểm tra biên dịch kiểu**

Run: `npx tsc --noEmit`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add src/modules/finance/seed.ts
git commit -m "feat(finance): default categories seeding"
```

---

### Task 9: Đăng ký — trang + server action (tạo user + household + seed)

**Files:**
- Create: `src/app/(auth)/register/actions.ts`
- Create: `src/app/(auth)/register/page.tsx`

- [ ] **Step 1: Tạo `src/app/(auth)/register/actions.ts`**

```ts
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
```

- [ ] **Step 2: Tạo `src/app/(auth)/register/page.tsx`**

```tsx
import Link from 'next/link'
import { registerAction } from './actions'

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Tạo tài khoản gia đình</h1>
      <form action={registerAction} className="flex flex-col gap-3">
        <input name="name" placeholder="Tên của bạn" required className="rounded border p-2" />
        <input name="email" type="email" placeholder="Email" required className="rounded border p-2" />
        <input name="password" type="password" placeholder="Mật khẩu (≥ 6 ký tự)" required className="rounded border p-2" />
        <input name="householdName" placeholder="Tên gia đình (tuỳ chọn)" className="rounded border p-2" />
        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Đăng ký</button>
      </form>
      <p className="text-sm">
        Đã có tài khoản? <Link href="/login" className="text-blue-600 underline">Đăng nhập</Link>
      </p>
    </main>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add "src/app/(auth)/register"
git commit -m "feat(auth): registration page creating household + seeded categories"
```

---

### Task 10: Đăng nhập + layout gốc + layout (app) có chốt bảo vệ

**Files:**
- Create: `src/app/(auth)/login/actions.ts`
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(app)/layout.tsx`
- Modify: `src/app/page.tsx` (chuyển hướng về /finance hoặc /login)

- [ ] **Step 1: Tạo `src/app/(auth)/login/actions.ts`**

```ts
'use server'

import { signIn } from '@/core/auth'

export async function loginAction(formData: FormData) {
  await signIn('credentials', {
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
    redirectTo: '/finance',
  })
}
```

- [ ] **Step 2: Tạo `src/app/(auth)/login/page.tsx`**

```tsx
import Link from 'next/link'
import { loginAction } from './actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>
}) {
  const { registered } = await searchParams
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Đăng nhập</h1>
      {registered ? (
        <p className="rounded bg-green-100 p-2 text-sm text-green-800">
          Đăng ký thành công, mời bạn đăng nhập.
        </p>
      ) : null}
      <form action={loginAction} className="flex flex-col gap-3">
        <input name="email" type="email" placeholder="Email" required className="rounded border p-2" />
        <input name="password" type="password" placeholder="Mật khẩu" required className="rounded border p-2" />
        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Đăng nhập</button>
      </form>
      <p className="text-sm">
        Chưa có tài khoản? <Link href="/register" className="text-blue-600 underline">Đăng ký</Link>
      </p>
    </main>
  )
}
```

- [ ] **Step 3: Tạo `src/app/(app)/layout.tsx` (chốt bảo vệ + nav)**

```tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth, signOut } from '@/core/auth'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="flex items-center justify-between border-b p-4">
        <span className="font-semibold">Gia đình</span>
        <form
          action={async () => {
            'use server'
            await signOut({ redirectTo: '/login' })
          }}
        >
          <button className="text-sm text-gray-500">Đăng xuất</button>
        </form>
      </header>

      <div className="pb-20">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-2xl border-t bg-white text-center text-xs">
        <Link href="/finance" className="flex-1 py-3 text-blue-600">Tổng quan</Link>
        <Link href="/finance/transactions/new" className="flex-1 py-3 text-gray-500">Thêm</Link>
      </nav>
    </div>
  )
}
```

- [ ] **Step 4: Sửa `src/app/page.tsx` để chuyển hướng**

```tsx
import { redirect } from 'next/navigation'
import { auth } from '@/core/auth'

export default async function Home() {
  const session = await auth()
  redirect(session?.user ? '/finance' : '/login')
}
```

- [ ] **Step 5: Commit**

```bash
git add "src/app/(auth)/login" "src/app/(app)/layout.tsx" src/app/page.tsx
git commit -m "feat(auth): login flow, protected app layout, root redirect"
```

---

### Task 11: Truy vấn giao dịch + integration test

**Files:**
- Create: `src/modules/finance/queries.ts`
- Test: `src/modules/finance/queries.integration.test.ts`

- [ ] **Step 1: Tạo `src/modules/finance/queries.ts`**

```ts
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { transactions, categories } from './schema'
import { users } from '@/core/db/schema/core'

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
```

- [ ] **Step 2: Viết integration test `src/modules/finance/queries.integration.test.ts`**

Test chạy trên Postgres thật (db ở Task 2, đã migrate). Tạo dữ liệu riêng rồi dọn.

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { db } from '@/core/db/client'
import { users, households, householdMembers } from '@/core/db/schema'
import { categories } from './schema'
import { createTransaction, listRecentTransactions, monthlyTotals } from './queries'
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
})

afterAll(async () => {
  await db.delete(households).where(eq(households.id, householdId))
  await db.delete(users).where(eq(users.id, userId))
})

describe('transactions queries', () => {
  it('tạo và liệt kê giao dịch theo household', async () => {
    await createTransaction({
      householdId,
      categoryId,
      paidByUserId: userId,
      type: 'expense',
      amount: 85000,
      note: 'Ăn trưa',
      occurredAt: new Date('2026-06-14T03:00:00Z'),
    })

    const list = await listRecentTransactions(householdId)
    expect(list.length).toBe(1)
    expect(list[0].amount).toBe(85000)
    expect(list[0].categoryName).toBe('Ăn uống')
    expect(list[0].paidByName).toBe('Test')
  })

  it('tính tổng thu/chi trong tháng', async () => {
    await createTransaction({
      householdId,
      categoryId: null,
      paidByUserId: userId,
      type: 'income',
      amount: 12000000,
      note: 'Lương',
      occurredAt: new Date('2026-06-10T03:00:00Z'),
    })

    const { start, end } = monthRange(new Date('2026-06-14T00:00:00Z'))
    const totals = await monthlyTotals(householdId, start, end)
    expect(totals.income).toBe(12000000)
    expect(totals.expense).toBe(85000)
    expect(totals.balance).toBe(12000000 - 85000)
  })
})
```

- [ ] **Step 3: Chạy integration test (cần db chạy + đã migrate + .env.local)**

Đảm bảo `docker compose up -d db` đang chạy và đã `npm run db:migrate`.
Run: `npm test -- queries.integration`
Expected: PASS cả 2 test. (Vitest tự nạp biến từ `.env.local`? Không — chạy với biến môi trường: trên PowerShell `$env:DATABASE_URL="postgres://t4t:t4t@localhost:5432/t4t"; npm test -- queries.integration`.)

> Nếu muốn tự nạp `.env.local` cho test, thêm `import 'dotenv/config'` đầu file test hoặc cấu hình `test.setupFiles`. Giữ đơn giản: truyền biến môi trường như trên.

- [ ] **Step 4: Commit**

```bash
git add src/modules/finance/queries.ts src/modules/finance/queries.integration.test.ts
git commit -m "feat(finance): transaction queries with integration tests"
```

---

### Task 12: Trang Dashboard (Tổng quan)

**Files:**
- Create: `src/app/(app)/finance/page.tsx`

- [ ] **Step 1: Tạo `src/app/(app)/finance/page.tsx`**

```tsx
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/core/auth'
import { monthlyTotals, listRecentTransactions } from '@/modules/finance/queries'
import { monthRange } from '@/core/date'
import { formatVND } from '@/core/money'

export default async function FinanceDashboard() {
  const session = await auth()
  const householdId = session?.user?.householdId
  if (!householdId) redirect('/login')

  const now = new Date()
  const { start, end } = monthRange(now)
  const [totals, recent] = await Promise.all([
    monthlyTotals(householdId, start, end),
    listRecentTransactions(householdId, 30),
  ])

  return (
    <main className="flex flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
        <div>
          <div className="text-xs text-gray-500">Số dư tháng {now.getMonth() + 1}</div>
          <div className="text-2xl font-bold">{formatVND(totals.balance)}</div>
        </div>
        <div className="text-right text-sm">
          <div className="text-green-600">Thu {formatVND(totals.income)}</div>
          <div className="text-red-500">Chi {formatVND(totals.expense)}</div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">Giao dịch gần đây</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-400">
            Chưa có giao dịch.{' '}
            <Link href="/finance/transactions/new" className="text-blue-600 underline">
              Thêm giao dịch đầu tiên
            </Link>
          </p>
        ) : (
          <ul className="divide-y">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                  {t.categoryIcon ?? '💸'}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm">{t.note || t.categoryName || 'Giao dịch'}</span>
                  <span className="text-xs text-gray-400">
                    {t.paidByName} · {t.categoryName ?? 'Khác'}
                  </span>
                </span>
                <span
                  className={`ml-auto font-semibold ${
                    t.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {t.type === 'income' ? '+' : '-'}
                  {formatVND(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add "src/app/(app)/finance/page.tsx"
git commit -m "feat(finance): dashboard with monthly totals and recent transactions"
```

---

### Task 13: Trang thêm giao dịch + server action

**Files:**
- Create: `src/app/(app)/finance/transactions/new/actions.ts`
- Create: `src/app/(app)/finance/transactions/new/page.tsx`

- [ ] **Step 1: Tạo `src/app/(app)/finance/transactions/new/actions.ts`**

```ts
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
```

- [ ] **Step 2: Tạo `src/app/(app)/finance/transactions/new/page.tsx`**

```tsx
import { redirect } from 'next/navigation'
import { auth } from '@/core/auth'
import { listCategories } from '@/modules/finance/queries'
import { createTransactionAction } from './actions'

export default async function NewTransactionPage() {
  const session = await auth()
  const householdId = session?.user?.householdId
  if (!householdId) redirect('/login')

  const cats = await listCategories(householdId)

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Thêm giao dịch</h1>
      <form action={createTransactionAction} className="flex flex-col gap-3">
        <select name="type" className="rounded border p-2" defaultValue="expense">
          <option value="expense">Chi</option>
          <option value="income">Thu</option>
        </select>

        <input name="amount" inputMode="numeric" placeholder="Số tiền (vd 85.000)" required className="rounded border p-2" />

        <select name="categoryId" className="rounded border p-2" defaultValue="">
          <option value="">— Chọn danh mục —</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name} ({c.type === 'income' ? 'thu' : 'chi'})
            </option>
          ))}
        </select>

        <input name="note" placeholder="Ghi chú" className="rounded border p-2" />
        <input name="occurredAt" type="date" className="rounded border p-2" />

        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Lưu</button>
      </form>
    </main>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add "src/app/(app)/finance/transactions/new"
git commit -m "feat(finance): add-transaction page and server action"
```

---

### Task 14: Kiểm thử thủ công đầu-cuối & chốt

**Files:** (không tạo file mới)

- [ ] **Step 1: Chạy toàn bộ unit + integration test**

Đảm bảo db chạy + đã migrate.
Run (PowerShell): `$env:DATABASE_URL="postgres://t4t:t4t@localhost:5432/t4t"; npm test`
Expected: tất cả test PASS (money, date, password, queries.integration).

- [ ] **Step 2: Chạy app và kiểm tra luồng thật**

Run: `npm run dev` (app trên host dùng `.env.local`), mở `http://localhost:3000`.
Kiểm tra theo thứ tự:
1. `/` chuyển hướng tới `/login`.
2. Vào `/register`, đăng ký tài khoản → quay về `/login?registered=1` với thông báo xanh.
3. Đăng nhập → vào `/finance`, thấy số dư 0 và dòng "Chưa có giao dịch".
4. Bấm "Thêm" → tạo một khoản **Chi** 85.000 danh mục "Ăn uống" → quay lại Dashboard thấy giao dịch và "Chi 85.000 ₫".
5. Thêm một khoản **Thu** 12.000.000 "Lương" → số dư cập nhật đúng (+11.915.000 ₫).
6. Bấm "Đăng xuất" → quay về `/login`; truy cập trực tiếp `/finance` khi chưa đăng nhập → bị đẩy về `/login`.

Expected: tất cả các bước hoạt động đúng.

- [ ] **Step 3: Xác minh chạy được hoàn toàn bằng Docker (app + db)**

Run: `docker compose down` rồi `docker compose up --build`
Expected: container `db` healthy, container `app` chạy migrate rồi `next dev`; mở `http://localhost:3000` lặp lại luồng ở Step 2 thành công. Dừng bằng `docker compose down`.

- [ ] **Step 4: Commit chốt (nếu có thay đổi nhỏ phát sinh)**

```bash
git add -A
git commit -m "chore: verify end-to-end foundation + transactions slice" --allow-empty
```

---

## Self-Review (đã thực hiện)

- **Spec coverage:** Stack (§2) ✓ · cấu trúc module mở rộng (§3, Task 3/8) ✓ · mô hình sổ chung + "ai chi" + tiền số nguyên VND (§4, Task 3/11) ✓ · danh mục (Task 8/13) ✓ · auth + household (§6, Task 6-10) ✓ · Docker local + đường VPS (§2, Task 2/14) ✓ · dashboard gọn ưu tiên giao dịch (§7, Task 12) ✓ · kiểm thử unit + integration (§8, Task 4-6, 11) ✓.
  - **Hoãn có chủ đích (ghi rõ ở đầu plan):** ngân sách+cảnh báo → Plan 2; định kỳ → Plan 3; báo cáo/biểu đồ + mời thành viên + shadcn/ui → Plan 4. E2E Playlist (Playwright) → Plan 4.
- **Placeholder scan:** không còn TBD/TODO; mọi bước có code/lệnh cụ thể.
- **Type consistency:** `NewTransactionInput`, `createTransaction`, `listRecentTransactions`, `monthlyTotals`, `listCategories`, `seedDefaultCategories`, `formatVND`, `parseVND`, `monthRange`, `hashPassword`, `verifyPassword` dùng nhất quán giữa các task; session có `user.id` + `user.householdId` khớp khai báo kiểu ở Task 7.

## Các plan tiếp theo (tóm tắt, sẽ viết riêng)
- **Plan 2 — Ngân sách & cảnh báo:** bảng `budgets`, `budget.ts` (TDD mức an toàn/sắp vượt/đã vượt), UI thanh tiến độ trên dashboard, trang quản lý ngân sách.
- **Plan 3 — Giao dịch định kỳ:** bảng `recurring_rules`, `recurring.ts` (TDD `next_run_at`), endpoint `/api/cron/recurring` bảo vệ bằng `CRON_SECRET`, lịch cron local (compose) + Vercel Cron.
- **Plan 4 — Báo cáo & hoàn thiện:** trang Báo cáo (biểu đồ tròn/cột), `household_invites` + mời thành viên, tích hợp shadcn/ui, E2E Playwright, Dockerfile production + `docker-compose.prod.yml` + Caddy, deploy Vercel + Neon.
