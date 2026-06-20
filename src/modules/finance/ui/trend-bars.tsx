'use client'

import { agg } from '../reporting'
import type { Tx } from '../reporting'
import { TREND_PREV } from '../config'
import { fmtTr } from '@/core/money'

interface TrendBarsProps {
  tx: Tx[]
  big?: boolean
}

export function TrendBars({ tx, big = false }: TrendBarsProps) {
  const H = big ? 200 : 130
  const curV = agg(tx).totExp
  const bars = [
    ...TREND_PREV.map((p) => ({ label: p.label, v: p.v, cur: false })),
    { label: 'T6', v: curV, cur: true },
  ]
  const max = Math.max(...bars.map((b) => b.v), 1)

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: big ? 10 : 6,
        height: H,
        paddingTop: 20,
      }}
    >
      {bars.map((bar) => {
        const barH = Math.max((bar.v / max) * (H - 44), 4)
        return (
          <div
            key={bar.label}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                fontSize: big ? 12 : 10,
                fontWeight: bar.cur ? 700 : 500,
                color: bar.cur ? 'oklch(0.46 0.10 158)' : '#9A958B',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {fmtTr(bar.v)}
            </span>
            <div
              style={{
                width: '100%',
                height: barH,
                borderRadius: 8,
                background: bar.cur
                  ? 'linear-gradient(to top, oklch(0.44 0.10 160), oklch(0.52 0.11 156))'
                  : '#EFEDE6',
              }}
            />
            <span
              style={{
                fontSize: big ? 12 : 10,
                fontWeight: bar.cur ? 700 : 500,
                color: bar.cur ? 'oklch(0.46 0.10 158)' : '#9A958B',
              }}
            >
              {bar.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
