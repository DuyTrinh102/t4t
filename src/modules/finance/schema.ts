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
  amount: bigint('amount', { mode: 'number' }).notNull(),
  note: text('note').notNull().default(''),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
