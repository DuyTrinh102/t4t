'use client'

import { CATEGORIES, type CategorySlug } from '../catalog'

interface CategoryChipProps {
  slug: CategorySlug
  size?: number
}

export function CategoryChip({ slug, size = 40 }: CategoryChipProps) {
  const cat = CATEGORIES[slug]
  // Insert alpha before closing paren: oklch(L C H) → oklch(L C H / 0.14)
  const bgColor = cat.color.replace(')', ' / 0.14)')

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        background: bgColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={size * 0.56}
        height={size * 0.56}
        viewBox="0 0 24 24"
        fill="none"
        stroke={cat.color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={cat.icon} />
      </svg>
    </div>
  )
}

interface CategoryDotProps {
  slug: CategorySlug
  size?: number
}

export function CategoryDot({ slug, size = 11 }: CategoryDotProps) {
  const cat = CATEGORIES[slug]
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: cat.color,
        flexShrink: 0,
      }}
    />
  )
}
