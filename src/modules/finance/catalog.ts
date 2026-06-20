export type CategorySlug = 'food' | 'transport' | 'shopping' | 'bills' | 'fun' | 'health' | 'salary' | 'other'

export interface CategoryDef {
  slug: CategorySlug
  label: string
  color: string   // oklch(...) string
  icon: string    // svg path 'd' attribute value
}

export const CATEGORIES: Record<CategorySlug, CategoryDef> = {
  food: {
    slug: 'food',
    label: 'Ăn uống',
    color: 'oklch(0.64 0.11 145)',
    icon: 'M7 2v8M9.2 2v8M5 2v4a2 2 0 0 0 4.2 0M16.5 2c-1.6 0-2.4 2.4-2.4 5.6 0 .9.7 1.5 2.4 1.5v6.9',
  },
  transport: {
    slug: 'transport',
    label: 'Di chuyển',
    color: 'oklch(0.60 0.10 240)',
    icon: 'M6 5.5h12a1 1 0 0 1 1 1V14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a1 1 0 0 1 1-1zM5.5 11h13M8.5 16v2M15.5 16v2',
  },
  shopping: {
    slug: 'shopping',
    label: 'Mua sắm',
    color: 'oklch(0.62 0.12 348)',
    icon: 'M6.5 8h11l-.9 9.6a1 1 0 0 1-1 .9H8.4a1 1 0 0 1-1-.9L6.5 8zM9.2 8V6.2a2.8 2.8 0 0 1 5.6 0V8',
  },
  bills: {
    slug: 'bills',
    label: 'Hóa đơn',
    color: 'oklch(0.68 0.10 80)',
    icon: 'M7 4h8a1 1 0 0 1 1 1v14l-2.2-1.3-2 1.3-2-1.3L7.6 19 6 19.9V5a1 1 0 0 1 1-1zM9.2 8h5.6M9.2 11.2h5.6M9.2 14.4h3.4',
  },
  fun: {
    slug: 'fun',
    label: 'Giải trí',
    color: 'oklch(0.58 0.11 300)',
    icon: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM10.2 8.6l5 3.4-5 3.4z',
  },
  health: {
    slug: 'health',
    label: 'Sức khỏe',
    color: 'oklch(0.63 0.12 25)',
    icon: 'M12 4.5v15M4.5 12h15',
  },
  salary: {
    slug: 'salary',
    label: 'Lương',
    color: 'oklch(0.52 0.11 156)',
    icon: 'M4.5 7.5h15v9h-15zM12 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4M7.5 7.5v9M16.5 7.5v9',
  },
  other: {
    slug: 'other',
    label: 'Thu khác',
    color: 'oklch(0.62 0.08 205)',
    icon: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
  },
}

export const EXPENSE_SLUGS: CategorySlug[] = ['food', 'transport', 'shopping', 'bills', 'fun', 'health']
export const INCOME_SLUGS: CategorySlug[] = ['salary', 'other']
export const PRIMARY = 'oklch(0.46 0.10 158)'
