'use client'

import { donutStops } from '../reporting'
import type { Tx } from '../reporting'

interface DonutProps {
  tx: Tx[]
  size: number
}

export function Donut({ tx, size }: DonutProps) {
  const stops = donutStops(tx)
  const hole = size * 0.30

  let gradient: string
  if (stops.length === 0) {
    gradient = '#EFEDE6'
  } else {
    const parts = stops.map(
      ({ color, startDeg, endDeg }) =>
        `${color} ${startDeg.toFixed(2)}deg, ${color} ${endDeg.toFixed(2)}deg`
    )
    gradient = `conic-gradient(from 0deg, ${parts.join(', ')})`
  }

  const maskValue = `radial-gradient(circle ${hole}px at center, transparent 98%, #000 100%)`

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: gradient,
        WebkitMask: maskValue,
        mask: maskValue,
        animation: 'pop .35s ease both',
      }}
    />
  )
}
