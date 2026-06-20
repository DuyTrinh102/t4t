import { categories } from './schema'
import { db } from '@/core/db/client'
import { CATEGORIES, EXPENSE_SLUGS, INCOME_SLUGS } from './catalog'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

export async function seedDefaultCategories(tx: Tx | typeof db, householdId: string) {
  const rows = [...EXPENSE_SLUGS, ...INCOME_SLUGS].map((slug) => {
    const cat = CATEGORIES[slug]
    return {
      householdId,
      name: cat.label,
      icon: cat.slug,
      color: cat.color,
      type: EXPENSE_SLUGS.includes(slug) ? ('expense' as const) : ('income' as const),
    }
  })
  await tx.insert(categories).values(rows)
}
