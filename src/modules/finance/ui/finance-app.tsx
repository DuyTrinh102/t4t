'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Tx } from '../reporting'
import {
  agg,
  topCategories,
  legend,
  historyGroups,
  budgetItems,
  kpis,
} from '../reporting'
import {
  CATEGORIES,
  EXPENSE_SLUGS,
  INCOME_SLUGS,
  type CategorySlug,
} from '../catalog'
import { MONTHLY_BUDGETS, GOALS } from '../config'
import { formatVND, fmtPlain, fmtTr } from '@/core/money'
import { CategoryChip, CategoryDot } from './category-chip'
import { Donut } from './donut'
import { TrendBars } from './trend-bars'

const TODAY = new Date().toISOString().slice(0, 10)

interface FinanceAppProps {
  tx: Tx[]
  userName: string
  addAction: (input: {
    type: 'income' | 'expense'
    amount: number
    slug: CategorySlug
    note: string
  }) => Promise<{ ok: true }>
  signOutAction: () => Promise<void>
}

type Screen = 'home' | 'history' | 'reports' | 'budget'
type Filter = 'all' | 'expense' | 'income'

// ─── TAB ICONS ────────────────────────────────────────────────────────────────
const TAB_ICONS: Record<string, string> = {
  home: 'M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z',
  history: 'M12 8v4l3 3M12 3a9 9 0 1 0 0 18A9 9 0 0 0 12 3z',
  reports: 'M5 19V5M5 19h14M9 16V9M13 16V6M17 16v-4',
  budget: 'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM12 6v6l4 2',
}

// ─── CARD STYLE ───────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 22,
  padding: '18px',
  boxShadow: '0 2px 10px rgba(35,33,28,.04)',
}

// ─── AMOUNT STYLE ─────────────────────────────────────────────────────────────
function amtStyle(type: 'income' | 'expense'): React.CSSProperties {
  return {
    fontSize: 14,
    fontWeight: 600,
    color: type === 'income' ? 'oklch(0.46 0.10 158)' : '#23211C',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  }
}

// ─── SCREEN HEADER ────────────────────────────────────────────────────────────
function ScreenHeader({ sub, title }: { sub: string; title: string }) {
  return (
    <div style={{ padding: '6px 22px 4px' }}>
      <div style={{ fontSize: 14, color: '#9A958B', fontWeight: 500 }}>{sub}</div>
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          color: '#23211C',
          letterSpacing: '-.02em',
          marginTop: 2,
        }}
      >
        {title}
      </div>
    </div>
  )
}

// ─── TRANSACTION ROW ─────────────────────────────────────────────────────────
function TxRow({ t, sub }: { t: Tx; sub: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 13,
        padding: '11px 0',
        borderBottom: '1px solid rgba(35,33,28,.05)',
      }}
    >
      <CategoryChip slug={t.slug} size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 500,
            color: '#23211C',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {t.note}
        </div>
        <div style={{ fontSize: 12, color: '#A8A296', marginTop: 1 }}>{sub}</div>
      </div>
      <div style={amtStyle(t.type)}>
        {t.type === 'income' ? '+' : '-'}
        {fmtTr(t.amount)}
      </div>
    </div>
  )
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export function FinanceApp({ tx, userName, addAction, signOutAction }: FinanceAppProps) {
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('home')
  const [filter, setFilter] = useState<Filter>('all')
  const [modal, setModal] = useState(false)
  const [draft, setDraft] = useState<{
    type: 'expense' | 'income'
    amount: string
    slug: CategorySlug
    note: string
  }>({ type: 'expense', amount: '', slug: 'food', note: '' })
  const [pending, setPending] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    setIsDesktop(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const a = agg(tx)
  const budgetSpent = Object.entries(MONTHLY_BUDGETS).reduce(
    (sum, [slug]) => sum + (a.exp[slug as CategorySlug] ?? 0),
    0
  )
  const budgetTotal = Object.values(MONTHLY_BUDGETS).reduce((s, v) => s + v, 0)
  const budgetPct = Math.min((budgetSpent / budgetTotal) * 100, 100)

  // ── NUMPAD ────────────────────────────────────────────────────────────────
  function pressKey(key: string) {
    setDraft((d) => {
      let s = d.amount
      if (key === '⌫') {
        s = s.slice(0, -1)
      } else if (key === '000') {
        if (s === '' || s === '0') return d
        s = s + '000'
      } else {
        if (s === '0') s = key
        else s = s + key
      }
      // strip leading zeros, max 12 digits
      s = s.replace(/^0+/, '') || ''
      if (s.length > 12) s = s.slice(0, 12)
      return { ...d, amount: s }
    })
  }

  // ── SAVE ─────────────────────────────────────────────────────────────────
  async function handleSave() {
    const amount = parseInt(draft.amount || '0', 10)
    if (!amount || pending) return
    setPending(true)
    try {
      await addAction({ type: draft.type, amount, slug: draft.slug, note: draft.note })
      setModal(false)
      router.refresh()
      setScreen('history')
    } finally {
      setPending(false)
    }
  }

  // ── OPEN MODAL ────────────────────────────────────────────────────────────
  function openModal() {
    setDraft({ type: 'expense', amount: '', slug: 'food', note: '' })
    setModal(true)
  }

  // ── TYPE TOGGLE ───────────────────────────────────────────────────────────
  function setType(type: 'expense' | 'income') {
    setDraft((d) => ({
      ...d,
      type,
      slug: type === 'expense' ? 'food' : 'salary',
    }))
  }

  const amountDisplay = draft.amount ? fmtPlain(parseInt(draft.amount, 10)) : '0'
  const saveDisabled = !draft.amount || draft.amount === '0' || pending

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#E9E6DF',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
      }}
    >
      {/* PHONE SURFACE */}
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          minHeight: '100vh',
          background: '#F6F4EF',
          position: 'relative',
          fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
          WebkitFontSmoothing: 'antialiased',
          ...(isDesktop
            ? {
                marginTop: 40,
                marginBottom: 40,
                minHeight: 'unset',
                borderRadius: 40,
                overflow: 'hidden',
                boxShadow: '0 32px 80px -16px rgba(35,33,28,.25)',
              }
            : {}),
        }}
      >
        {/* SCROLLABLE REGION */}
        <div
          style={{
            height: isDesktop ? 874 : '100vh',
            overflowY: 'auto',
            overflowX: 'hidden',
            paddingTop: 58,
            paddingBottom: 132,
          }}
        >
          {/* ═══════════════════════════════════ HOME ══════════════════════════ */}
          {screen === 'home' && (
            <div style={{ animation: 'fadeUp .3s ease both' }}>
              {/* HEADER */}
              <div style={{ padding: '6px 22px 4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 14, color: '#9A958B', fontWeight: 500 }}>
                    Xin chào, {userName} 👋
                  </div>
                  <button
                    onClick={async () => { await signOutAction() }}
                    style={{
                      fontSize: 12,
                      color: '#9A958B',
                      fontWeight: 500,
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '4px 8px',
                    }}
                  >
                    Đăng xuất
                  </button>
                </div>
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 700,
                    color: '#23211C',
                    letterSpacing: '-.02em',
                    marginTop: 2,
                  }}
                >
                  Tổng quan
                </div>
              </div>

              {/* BALANCE CARD */}
              <div
                style={{
                  margin: '16px 18px 0',
                  borderRadius: 26,
                  padding: '22px 22px 20px',
                  background:
                    'linear-gradient(155deg, oklch(0.46 0.10 158), oklch(0.40 0.09 162))',
                  boxShadow: '0 16px 30px -12px oklch(0.46 0.10 158 / .5)',
                  color: '#fff',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,.72)' }}>
                  Số dư khả dụng
                </div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 700,
                    letterSpacing: '-.02em',
                    marginTop: 4,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatVND(a.balance)}
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <div
                    style={{
                      flex: 1,
                      background: 'rgba(255,255,255,.12)',
                      borderRadius: 15,
                      padding: '11px 13px',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,.7)', fontWeight: 500 }}>
                      Thu tháng này
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        marginTop: 3,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {fmtTr(a.totInc)}
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      background: 'rgba(255,255,255,.12)',
                      borderRadius: 15,
                      padding: '11px 13px',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,.7)', fontWeight: 500 }}>
                      Chi tháng này
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        marginTop: 3,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {fmtTr(a.totExp)}
                    </div>
                  </div>
                </div>
              </div>

              {/* BUDGET SUMMARY */}
              <div style={{ margin: '14px 18px 0', ...card }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C' }}>
                    Ngân sách tháng 6
                  </span>
                  <span style={{ fontSize: 13, color: '#9A958B', fontWeight: 500 }}>
                    {(() => { const now = new Date(); const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate(); return `còn ${daysLeft} ngày` })()}
                  </span>
                </div>
                <div
                  style={{
                    height: 11,
                    borderRadius: 99,
                    background: '#EFEDE6',
                    margin: '13px 0 9px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${budgetPct}%`,
                      borderRadius: 99,
                      background:
                        budgetPct > 90
                          ? '#EF4444'
                          : 'linear-gradient(to right, oklch(0.52 0.11 156), oklch(0.46 0.10 158))',
                      transition: 'width .4s ease',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#6B675F', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                    {fmtTr(budgetSpent)} / {fmtTr(budgetTotal)}
                  </span>
                  <span
                    style={{
                      color: 'oklch(0.46 0.10 158)',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    Còn {fmtTr(budgetTotal - budgetSpent)}
                  </span>
                </div>
              </div>

              {/* TOP CATEGORIES */}
              <div style={{ margin: '14px 18px 0', ...card, paddingBottom: 8 }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C', marginBottom: 14 }}>
                  Chi nhiều nhất
                </div>
                {topCategories(tx).map((c) => (
                  <div
                    key={c.slug}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}
                  >
                    <CategoryChip slug={c.slug} size={40} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 6,
                        }}
                      >
                        <span style={{ fontSize: 13.5, fontWeight: 500, color: '#33312B' }}>
                          {CATEGORIES[c.slug].label}
                        </span>
                        <span
                          style={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: '#33312B',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {fmtTr(c.amount)}
                        </span>
                      </div>
                      <div
                        style={{
                          height: 7,
                          borderRadius: 99,
                          background: '#EFEDE6',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${c.pct * 100}%`,
                            borderRadius: 99,
                            background: CATEGORIES[c.slug].color,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {topCategories(tx).length === 0 && (
                  <div style={{ padding: '8px 0 8px', textAlign: 'center', color: '#A8A296', fontSize: 14 }}>
                    Chưa có chi tiêu
                  </div>
                )}
              </div>

              {/* RECENT TRANSACTIONS */}
              <div style={{ margin: '14px 18px 0' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    padding: '0 4px 10px',
                  }}
                >
                  <span style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C' }}>Gần đây</span>
                  <span
                    onClick={() => setScreen('history')}
                    style={{
                      fontSize: 13,
                      color: 'oklch(0.46 0.10 158)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Xem tất cả
                  </span>
                </div>
                <div style={{ background: '#fff', borderRadius: 22, padding: '6px 16px', boxShadow: '0 2px 10px rgba(35,33,28,.04)' }}>
                  {tx.slice(0, 5).map((t) => (
                    <TxRow
                      key={t.id}
                      t={t}
                      sub={`${CATEGORIES[t.slug].label} · ${t.date.slice(8, 10)}/${t.date.slice(5, 7)}`}
                    />
                  ))}
                  {tx.length === 0 && (
                    <div style={{ padding: '20px 0', textAlign: 'center', color: '#A8A296', fontSize: 14 }}>
                      Chưa có giao dịch
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════ HISTORY ═══════════════════════ */}
          {screen === 'history' && (
            <div style={{ animation: 'fadeUp .3s ease both' }}>
              <ScreenHeader sub="Tháng 6, 2026" title="Lịch sử" />

              {/* FILTER CHIPS */}
              <div style={{ display: 'flex', gap: 8, padding: '14px 18px 6px' }}>
                {(['all', 'expense', 'income'] as Filter[]).map((f) => {
                  const labels: Record<Filter, string> = { all: 'Tất cả', expense: 'Chi', income: 'Thu' }
                  const active = filter === f
                  return (
                    <div
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        padding: '7px 16px',
                        borderRadius: 99,
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: active ? 'oklch(0.46 0.10 158)' : '#fff',
                        color: active ? '#fff' : '#6B675F',
                        border: active ? 'none' : '1px solid rgba(35,33,28,.08)',
                        transition: 'all .15s ease',
                      }}
                    >
                      {labels[f]}
                    </div>
                  )
                })}
              </div>

              {/* HISTORY GROUPS */}
              {historyGroups(tx, filter, TODAY).map((g) => (
                <div key={g.date} style={{ margin: '8px 18px 0' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      padding: '10px 4px 8px',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#6B675F' }}>
                      {g.dateLabel}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#9A958B',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {g.totalKind === 'expense' ? '-' : '+'}
                      {fmtTr(g.total)}
                    </span>
                  </div>
                  <div
                    style={{
                      background: '#fff',
                      borderRadius: 20,
                      padding: '4px 16px',
                      boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                    }}
                  >
                    {g.items.map((t) => (
                      <TxRow
                        key={t.id}
                        t={t}
                        sub={CATEGORIES[t.slug].label}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {historyGroups(tx, filter, TODAY).length === 0 && (
                <div
                  style={{
                    padding: '40px 20px',
                    textAlign: 'center',
                    color: '#A8A296',
                    fontSize: 14,
                  }}
                >
                  Không có giao dịch
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════ REPORTS (mobile) ══════════════ */}
          {screen === 'reports' && !isDesktop && (
            <div style={{ animation: 'fadeUp .3s ease both' }}>
              <ScreenHeader sub="Tháng 6, 2026" title="Báo cáo" />

              {/* DONUT CARD */}
              <div style={{ margin: '16px 18px 0', ...card }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C', marginBottom: 6 }}>
                  Cơ cấu chi tiêu
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 8 }}>
                  <div
                    style={{
                      position: 'relative',
                      width: 140,
                      height: 140,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Donut tx={tx} size={140} />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                      }}
                    >
                      <div style={{ fontSize: 11, color: '#A8A296', fontWeight: 500 }}>Tổng chi</div>
                      <div
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          color: '#23211C',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {fmtTr(a.totExp)}
                      </div>
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {legend(tx).map((l) => (
                      <div
                        key={l.slug}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          marginBottom: 11,
                        }}
                      >
                        <CategoryDot slug={l.slug} size={11} />
                        <span style={{ flex: 1, fontSize: 13, color: '#33312B', fontWeight: 500 }}>
                          {CATEGORIES[l.slug].label}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#23211C' }}>
                          {l.pct}%
                        </span>
                      </div>
                    ))}
                    {legend(tx).length === 0 && (
                      <div style={{ fontSize: 13, color: '#A8A296' }}>Chưa có dữ liệu</div>
                    )}
                  </div>
                </div>
              </div>

              {/* TREND CARD */}
              <div style={{ margin: '14px 18px 0', ...card }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C', marginBottom: 4 }}>
                  Chi tiêu 6 tháng
                </div>
                <TrendBars tx={tx} big={false} />
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════ REPORTS (desktop) ═════════════ */}
          {screen === 'reports' && isDesktop && (
            <div style={{ animation: 'fadeUp .3s ease both', padding: '0 24px 24px' }}>
              <ScreenHeader sub="Tháng 6, 2026" title="Báo cáo" />

              {/* KPI ROW */}
              {(() => {
                const k = kpis(tx)
                const kpiCards = [
                  { label: 'Thu nhập', value: fmtTr(k.totInc), delta: '+12%', positive: true },
                  { label: 'Chi tiêu', value: fmtTr(k.totExp), delta: '-3%', positive: false },
                  { label: 'Tiết kiệm', value: fmtTr(k.net), delta: '+8%', positive: true },
                  { label: 'Số dư', value: fmtTr(k.balance), delta: '', positive: true },
                ]
                return (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 12,
                      marginTop: 16,
                    }}
                  >
                    {kpiCards.map((kpi) => (
                      <div
                        key={kpi.label}
                        style={{
                          background: '#fff',
                          borderRadius: 18,
                          padding: '18px 16px',
                          boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                        }}
                      >
                        <div style={{ fontSize: 13, color: '#9A958B', fontWeight: 500 }}>
                          {kpi.label}
                        </div>
                        <div
                          style={{
                            fontSize: 22,
                            fontWeight: 700,
                            color: '#23211C',
                            letterSpacing: '-.02em',
                            marginTop: 6,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {kpi.value}
                        </div>
                        {kpi.delta && (
                          <div
                            style={{
                              fontSize: 12,
                              color: kpi.positive ? 'oklch(0.46 0.10 158)' : '#EF4444',
                              fontWeight: 600,
                              marginTop: 4,
                            }}
                          >
                            {kpi.delta}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              })()}

              {/* TWO COLUMNS: DONUT + TREND */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.35fr',
                  gap: 12,
                  marginTop: 12,
                }}
              >
                {/* DONUT */}
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 18,
                    padding: 24,
                    boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#23211C', marginBottom: 18 }}>
                    Cơ cấu chi tiêu
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <div
                      style={{
                        position: 'relative',
                        width: 160,
                        height: 160,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Donut tx={tx} size={160} />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                        }}
                      >
                        <div style={{ fontSize: 12, color: '#A8A296', fontWeight: 500 }}>Tổng chi</div>
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                            color: '#23211C',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {fmtTr(a.totExp)}
                        </div>
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {legend(tx).map((l) => (
                        <div
                          key={l.slug}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            marginBottom: 11,
                          }}
                        >
                          <CategoryDot slug={l.slug} size={11} />
                          <span
                            style={{
                              flex: 1,
                              fontSize: 13,
                              color: '#33312B',
                              fontWeight: 500,
                            }}
                          >
                            {CATEGORIES[l.slug].label}
                          </span>
                          <span
                            style={{
                              fontSize: 12,
                              color: '#9A958B',
                              fontVariantNumeric: 'tabular-nums',
                              marginRight: 8,
                            }}
                          >
                            {fmtTr(l.amount)}
                          </span>
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: '#23211C',
                              width: 34,
                              textAlign: 'right',
                            }}
                          >
                            {l.pct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* TREND */}
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 18,
                    padding: 24,
                    boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#23211C', marginBottom: 8 }}>
                    Xu hướng chi tiêu
                  </div>
                  <TrendBars tx={tx} big={true} />
                </div>
              </div>

              {/* BUDGET TABLE + RECENT */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.35fr 1fr',
                  gap: 12,
                  marginTop: 12,
                }}
              >
                {/* BUDGET TABLE */}
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 18,
                    padding: 24,
                    boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#23211C', marginBottom: 6 }}>
                    Ngân sách theo danh mục
                  </div>
                  {budgetItems(tx).map((b) => (
                    <div
                      key={b.slug}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '13px 0',
                        borderBottom: '1px solid rgba(35,33,28,.05)',
                      }}
                    >
                      <CategoryChip slug={b.slug} size={36} />
                      <span style={{ width: 80, fontSize: 14, fontWeight: 500, color: '#23211C' }}>
                        {CATEGORIES[b.slug].label}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: 8,
                          borderRadius: 99,
                          background: '#EFEDE6',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.min(b.realPct, 100)}%`,
                            borderRadius: 99,
                            background: b.over
                              ? '#EF4444'
                              : 'linear-gradient(to right, oklch(0.52 0.11 156), oklch(0.46 0.10 158))',
                          }}
                        />
                      </div>
                      <span
                        style={{
                          width: 130,
                          textAlign: 'right',
                          fontSize: 13,
                          color: '#6B675F',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {fmtTr(b.spent)} / {fmtTr(b.limit)}
                      </span>
                      <span
                        style={{
                          width: 70,
                          textAlign: 'right',
                          fontSize: 13,
                          fontWeight: 600,
                          color: b.over ? '#EF4444' : 'oklch(0.46 0.10 158)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {b.over
                          ? `Vượt ${fmtTr(b.spent - b.limit)}`
                          : `${Math.round(b.realPct)}%`}
                      </span>
                    </div>
                  ))}
                </div>

                {/* RECENT (desktop) */}
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 18,
                    padding: 24,
                    boxShadow: '0 2px 10px rgba(35,33,28,.04)',
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#23211C', marginBottom: 6 }}>
                    Giao dịch gần đây
                  </div>
                  {tx.slice(0, 8).map((t) => (
                    <TxRow
                      key={t.id}
                      t={t}
                      sub={`${CATEGORIES[t.slug].label} · ${t.date.slice(8, 10)}/${t.date.slice(5, 7)}`}
                    />
                  ))}
                  {tx.length === 0 && (
                    <div style={{ padding: '20px 0', textAlign: 'center', color: '#A8A296', fontSize: 14 }}>
                      Chưa có giao dịch
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════ BUDGET ════════════════════════ */}
          {screen === 'budget' && (
            <div style={{ animation: 'fadeUp .3s ease both' }}>
              <ScreenHeader sub="Tháng 6, 2026" title="Ngân sách" />

              {/* BUDGET BY CATEGORY */}
              <div style={{ margin: '14px 18px 0', ...card }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#23211C', marginBottom: 6 }}>
                  Theo danh mục
                </div>
                {budgetItems(tx).map((b) => (
                  <div
                    key={b.slug}
                    style={{ padding: '13px 0', borderBottom: '1px solid rgba(35,33,28,.05)' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 11,
                        marginBottom: 9,
                      }}
                    >
                      <CategoryChip slug={b.slug} size={36} />
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: '#23211C' }}>
                        {CATEGORIES[b.slug].label}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: b.over ? '#EF4444' : 'oklch(0.46 0.10 158)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {b.over
                          ? `Vượt ${fmtTr(b.spent - b.limit)}`
                          : `${Math.round(b.realPct)}%`}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 99,
                        background: '#EFEDE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(b.realPct, 100)}%`,
                          borderRadius: 99,
                          background: b.over
                            ? '#EF4444'
                            : 'linear-gradient(to right, oklch(0.52 0.11 156), oklch(0.46 0.10 158))',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: 7,
                        fontSize: 12,
                        color: '#9A958B',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>{fmtTr(b.spent)}</span>
                      <span>{fmtTr(b.limit)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* GOALS */}
              <div
                style={{
                  margin: '18px 18px 0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  padding: '0 4px',
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 700, color: '#23211C' }}>
                  Mục tiêu tiết kiệm
                </span>
              </div>
              {GOALS.map((g) => {
                const pct = Math.min(Math.round((g.saved / g.target) * 100), 100)
                return (
                  <div key={g.name} style={{ margin: '12px 18px 0', ...card }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 13 }}>
                      <CategoryChip slug={g.slug} size={40} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 600, color: '#23211C' }}>
                          {g.name}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#9A958B', marginTop: 1 }}>
                          {g.eta}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: 'oklch(0.46 0.10 158)',
                        }}
                      >
                        {pct}%
                      </div>
                    </div>
                    <div
                      style={{
                        height: 9,
                        borderRadius: 99,
                        background: '#EFEDE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          borderRadius: 99,
                          background:
                            'linear-gradient(to right, oklch(0.52 0.11 156), oklch(0.46 0.10 158))',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: 8,
                        fontSize: 13,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span style={{ color: '#33312B', fontWeight: 600 }}>{fmtTr(g.saved)}</span>
                      <span style={{ color: '#A8A296' }}>/ {fmtTr(g.target)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ═══════════════════════════════════ TAB BAR ═══════════════════════ */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 40,
            padding: '10px 16px 30px',
            background: 'linear-gradient(to top, #F6F4EF 62%, rgba(246,244,239,0))',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255,255,255,.86)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              border: '1px solid rgba(35,33,28,.05)',
              borderRadius: 26,
              padding: '9px 6px',
              boxShadow: '0 10px 28px -8px rgba(35,33,28,.18)',
            }}
          >
            {/* LEFT TABS */}
            {([
              { s: 'home', label: 'Tổng quan' },
              { s: 'history', label: 'Lịch sử' },
            ] as { s: Screen; label: string }[]).map(({ s, label }) => {
              const active = screen === s
              return (
                <div
                  key={s}
                  onClick={() => setScreen(s)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    cursor: 'pointer',
                    padding: '4px 0',
                  }}
                >
                  <svg
                    width={22}
                    height={22}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={active ? 'oklch(0.46 0.10 158)' : '#9A958B'}
                    strokeWidth={active ? 2.2 : 1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={TAB_ICONS[s]} />
                  </svg>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: active ? 700 : 500,
                      color: active ? 'oklch(0.46 0.10 158)' : '#9A958B',
                    }}
                  >
                    {label}
                  </span>
                </div>
              )
            })}

            {/* CENTER + BUTTON */}
            <div
              onClick={openModal}
              style={{ flexShrink: 0, width: 56, display: 'flex', justifyContent: 'center', cursor: 'pointer' }}
            >
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 18,
                  background:
                    'linear-gradient(150deg, oklch(0.52 0.11 156), oklch(0.44 0.10 160))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 18px -4px oklch(0.5 0.11 158 / .55)',
                }}
              >
                <svg
                  width={26}
                  height={26}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </div>
            </div>

            {/* RIGHT TABS */}
            {([
              { s: 'reports', label: 'Báo cáo' },
              { s: 'budget', label: 'Ngân sách' },
            ] as { s: Screen; label: string }[]).map(({ s, label }) => {
              const active = screen === s
              return (
                <div
                  key={s}
                  onClick={() => setScreen(s)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    cursor: 'pointer',
                    padding: '4px 0',
                  }}
                >
                  <svg
                    width={22}
                    height={22}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={active ? 'oklch(0.46 0.10 158)' : '#9A958B'}
                    strokeWidth={active ? 2.2 : 1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={TAB_ICONS[s]} />
                  </svg>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: active ? 700 : 500,
                      color: active ? 'oklch(0.46 0.10 158)' : '#9A958B',
                    }}
                  >
                    {label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* ═══════════════════════════════════ ADD MODAL ═════════════════════ */}
        {modal && (
          <>
            {/* BACKDROP */}
            <div
              onClick={() => setModal(false)}
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(35,33,28,.40)',
                zIndex: 50,
                animation: 'fadeUp .2s ease both',
              }}
            />

            {/* SHEET */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 60,
                background: '#F6F4EF',
                borderRadius: '28px 28px 0 0',
                animation: 'pop .28s ease both',
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
              }}
            >
              {/* DRAG HANDLE */}
              <div
                style={{
                  width: 38,
                  height: 5,
                  borderRadius: 99,
                  background: 'rgba(35,33,28,.15)',
                  margin: '10px auto 6px',
                }}
              />

              {/* HEADER */}
              <div
                style={{
                  padding: '6px 22px 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 19, fontWeight: 700, color: '#23211C' }}>
                  Giao dịch mới
                </span>
                <div
                  onClick={() => setModal(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 99,
                    background: '#F0EEE7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <svg
                    width={15}
                    height={15}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6B675F"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </div>
              </div>

              {/* TYPE TOGGLE */}
              <div
                style={{
                  margin: '16px 22px 0',
                  display: 'flex',
                  background: '#F0EEE7',
                  borderRadius: 14,
                  padding: 4,
                }}
              >
                {(['expense', 'income'] as const).map((t) => {
                  const active = draft.type === t
                  return (
                    <div
                      key={t}
                      onClick={() => setType(t)}
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        padding: '9px 0',
                        borderRadius: 11,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: active ? '#fff' : 'transparent',
                        color: active ? '#23211C' : '#9A958B',
                        boxShadow: active
                          ? '0 2px 8px rgba(35,33,28,.08)'
                          : 'none',
                        transition: 'all .15s ease',
                      }}
                    >
                      {t === 'expense' ? 'Chi tiền' : 'Thu tiền'}
                    </div>
                  )
                })}
              </div>

              {/* AMOUNT DISPLAY */}
              <div style={{ textAlign: 'center', padding: '22px 22px 10px' }}>
                <div style={{ fontSize: 13, color: '#9A958B', fontWeight: 500 }}>Số tiền</div>
                <div
                  style={{
                    fontSize: 44,
                    fontWeight: 700,
                    letterSpacing: '-.02em',
                    marginTop: 2,
                    fontVariantNumeric: 'tabular-nums',
                    color: draft.amount ? '#23211C' : '#EFEDE6',
                  }}
                >
                  {amountDisplay}
                  <span style={{ fontSize: 22, fontWeight: 600, marginLeft: 4 }}>₫</span>
                </div>
              </div>

              {/* CATEGORY CHIPS */}
              <div
                style={{
                  padding: '2px 18px 0',
                  display: 'flex',
                  gap: 9,
                  overflowX: 'auto',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {(draft.type === 'expense' ? EXPENSE_SLUGS : INCOME_SLUGS).map((slug) => {
                  const selected = draft.slug === slug
                  return (
                    <div
                      key={slug}
                      onClick={() => setDraft((d) => ({ ...d, slug }))}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        padding: '8px 10px',
                        borderRadius: 16,
                        border: selected
                          ? `2px solid oklch(0.46 0.10 158)`
                          : '2px solid transparent',
                        background: selected ? 'rgba(71,128,94,.07)' : 'transparent',
                        flexShrink: 0,
                        transition: 'all .12s ease',
                      }}
                    >
                      <CategoryChip slug={slug} size={40} />
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 500,
                          color: '#6B675F',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {CATEGORIES[slug].label}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* NUMPAD */}
              <div
                style={{
                  padding: '14px 18px 0',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 9,
                }}
              >
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) => (
                  <div
                    key={k}
                    onClick={() => pressKey(k)}
                    style={{
                      height: 52,
                      borderRadius: 15,
                      background: '#fff',
                      border: '1px solid rgba(35,33,28,.06)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 600,
                      color: '#23211C',
                      cursor: 'pointer',
                      fontVariantNumeric: 'tabular-nums',
                      userSelect: 'none',
                    }}
                  >
                    {k}
                  </div>
                ))}
              </div>

              {/* SAVE BUTTON */}
              <div style={{ padding: '14px 18px 26px' }}>
                <div
                  onClick={handleSave}
                  style={{
                    padding: '16px 0',
                    borderRadius: 18,
                    textAlign: 'center',
                    fontSize: 16,
                    fontWeight: 700,
                    cursor: saveDisabled ? 'not-allowed' : 'pointer',
                    background: saveDisabled
                      ? '#EFEDE6'
                      : 'linear-gradient(150deg, oklch(0.52 0.11 156), oklch(0.44 0.10 160))',
                    color: saveDisabled ? '#9A958B' : '#fff',
                    boxShadow: saveDisabled
                      ? 'none'
                      : '0 8px 18px -4px oklch(0.5 0.11 158 / .4)',
                    transition: 'all .15s ease',
                  }}
                >
                  {pending ? 'Đang lưu…' : 'Lưu giao dịch'}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
