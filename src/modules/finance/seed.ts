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
