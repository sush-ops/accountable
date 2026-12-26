import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  Phone,
  Mail,
  FileText,
  ArrowRightLeft,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'
import { useDashboard, useMarkDone } from './api'
import { useTheme } from '@/lib/theme'
import type { ActivityItem, FollowUpItem, PipelineStage } from './types'
import { money, axisLabel, formatShortMonth, formatDate, formatDateTime } from '@/lib/format'
import { Skeleton } from '@/components/Skeleton'

// ── Color constants ──────────────────────────────────────────────────────────
const PRIMARY = '#06D6A0'
const PRIMARY_DARK = '#04A07A'
const SECONDARY = '#FFC145'
const TERTIARY = '#F78C6B'
const INFO = '#118AB2'
const ALERT = '#EF476F'
const INK = '#073B4C'

const STAGE_COLORS: Record<string, string> = {
  new: '#118AB2',
  qualified: '#06D6A0',
  proposal: '#FFC145',
  negotiation: '#F78C6B',
}

const STAGE_ORDER = ['new', 'qualified', 'proposal', 'negotiation'] as const

const CARD = {
  background: 'var(--color-surface)',
  borderRadius: 'var(--radius-lg)',
  boxShadow: 'var(--shadow-card)',
} as const

// ── Utilities ────────────────────────────────────────────────────────────────
function greet() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function todayLabel() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function computeTrend(
  current: number,
  previous: number,
): { dir: 'up' | 'down'; label: string } | null {
  if (previous === 0 && current === 0) return null
  if (previous === 0) return { dir: 'up', label: 'new this month' }
  const diff = current - previous
  if (diff === 0) return null
  const pct = Math.abs(Math.round((diff / previous) * 100))
  return { dir: diff > 0 ? 'up' : 'down', label: `${pct}% vs last month` }
}

function badgeType(item: ActivityItem): 'call' | 'email' | 'note' | 'stage' {
  if (item.source === 'stage_change') return 'stage'
  const s = item.summary.toLowerCase()
  if (s.startsWith('call')) return 'call'
  if (s.startsWith('email')) return 'email'
  return 'note'
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ── KPI Tile ─────────────────────────────────────────────────────────────────
function KpiTile({
  label,
  value,
  hint,
  accent,
  trend,
}: {
  label: string
  value: string
  hint?: string
  accent: string
  trend?: { dir: 'up' | 'down'; label: string } | null
}) {
  return (
    <div style={{ ...CARD, padding: '18px 20px 16px', position: 'relative', overflow: 'hidden' }}>
      <div
        style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: accent }}
      />
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          opacity: 0.4,
          marginBottom: 10,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 26,
          lineHeight: 1,
          letterSpacing: '-0.5px',
        }}
      >
        {value}
      </div>
      {hint && <div style={{ fontSize: 11, opacity: 0.35, marginTop: 4 }}>{hint}</div>}
      <div style={{ marginTop: 7, minHeight: 22 }}>
        {trend && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 7px',
              borderRadius: 5,
              color: trend.dir === 'up' ? PRIMARY_DARK : ALERT,
              background: trend.dir === 'up' ? 'rgba(6,214,160,.1)' : 'rgba(239,71,111,.08)',
            }}
          >
            {trend.dir === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
            {trend.label}
          </span>
        )}
      </div>
    </div>
  )
}

// ── SVG Funnel ────────────────────────────────────────────────────────────────
function FunnelSvg({ stages }: { stages: PipelineStage[] }) {
  const W = 400,
    H = 200,
    bandH = H / 4
  const topW = 390,
    bottomW = 150,
    step = (topW - bottomW) / 4
  const dataMap = Object.fromEntries(stages.map((s) => [s.stage, s]))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', maxHeight: 200 }}>
      {STAGE_ORDER.map((stageKey, i) => {
        const tw = topW - i * step
        const bw = topW - (i + 1) * step
        const tl = (W - tw) / 2,
          bl = (W - bw) / 2
        const ty = i * bandH,
          by = (i + 1) * bandH
        const path = `M ${tl} ${ty} L ${tl + tw} ${ty} L ${bl + bw} ${by} L ${bl} ${by} Z`
        const mx = W / 2,
          my = ty + bandH / 2
        const textCol = stageKey === 'proposal' ? INK : '#fff'
        const sd = dataMap[stageKey]

        return (
          <g key={stageKey}>
            <path d={path} fill={STAGE_COLORS[stageKey]} opacity={0.9} />
            <text
              x={mx}
              y={my - 7}
              textAnchor="middle"
              fill={textCol}
              fontSize={12}
              fontWeight={700}
              fontFamily="Instrument Sans, sans-serif"
            >
              {cap(stageKey)}
            </text>
            {sd && (
              <text
                x={mx}
                y={my + 10}
                textAnchor="middle"
                fill={textCol}
                fontSize={11}
                opacity={0.9}
                fontFamily="JetBrains Mono, monospace"
              >
                {money(sd.value)} · exp {money(sd.expected_revenue)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ── Recharts custom tooltips ──────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function RevTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-mist)',
        borderRadius: 8,
        padding: '8px 12px',
        fontSize: 12,
        fontFamily: 'var(--font-mono)',
      }}
    >
      {money(payload[0].value)}
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function BarTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const n: number = payload[0].value
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-mist)',
        borderRadius: 8,
        padding: '8px 12px',
        fontSize: 12,
      }}
    >
      {n} {n === 1 ? 'deal' : 'deals'}
    </div>
  )
}

// ── Activity feed ─────────────────────────────────────────────────────────────
const BADGE: Record<string, { bg: string; color: string }> = {
  call: { bg: 'var(--badge-call-bg)', color: 'var(--badge-call-color)' },
  email: { bg: 'var(--badge-email-bg)', color: 'var(--badge-email-color)' },
  note: { bg: 'var(--badge-email-bg)', color: 'var(--badge-email-color)' },
  stage: { bg: 'var(--badge-stage-bg)', color: 'var(--badge-stage-color)' },
}

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div style={{ ...CARD, padding: '18px 20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 14,
        }}
      >
        <h3 style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.1px' }}>Recent Activity</h3>
        <span style={{ fontSize: 11, opacity: 0.35 }}>Last 20 entries</span>
      </div>
      <div style={{ overflowY: 'auto', maxHeight: 320 }}>
        {items.length === 0 && (
          <div style={{ fontSize: 13, opacity: 0.4, padding: '12px 0' }}>No recent activity.</div>
        )}
        {items.map((item, idx) => {
          const type = badgeType(item)
          const { bg, color } = BADGE[type]
          const summary = item.summary.includes(': ')
            ? item.summary.slice(item.summary.indexOf(': ') + 2)
            : item.summary
          return (
            <div
              key={`${item.source}-${item.id}`}
              style={{
                display: 'flex',
                gap: 10,
                padding: '9px 0',
                borderBottom: idx < items.length - 1 ? '1px solid var(--color-mist)' : 'none',
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 1,
                }}
              >
                {type === 'call' && <Phone size={13} color={color} />}
                {type === 'email' && <Mail size={13} color={color} />}
                {type === 'note' && <FileText size={13} color={color} />}
                {type === 'stage' && <ArrowRightLeft size={13} color={color} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, lineHeight: 1.4 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '1px 6px',
                      borderRadius: 4,
                      fontSize: 10,
                      fontWeight: 700,
                      marginRight: 5,
                      background: bg,
                      color,
                    }}
                  >
                    {type}
                  </span>
                  {summary || item.summary}
                </div>
                <div style={{ fontSize: 11, opacity: 0.38, marginTop: 2 }}>
                  {formatDateTime(item.occurred_at)}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Follow-ups panel ──────────────────────────────────────────────────────────
function FollowUpEntry({
  item,
  isOverdue,
  onMarkDone,
}: {
  item: FollowUpItem
  isOverdue: boolean
  onMarkDone: (item: FollowUpItem) => void
}) {
  const accentColor = isOverdue ? ALERT : PRIMARY
  return (
    <div
      style={{
        padding: '9px 11px',
        borderRadius: 8,
        marginBottom: 6,
        background: isOverdue ? 'var(--followup-overdue-bg)' : 'var(--followup-upcoming-bg)',
        borderLeft: `2px solid ${accentColor}`,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 1 }}>
        {item.description || '(no description)'}
      </div>
      <div style={{ fontSize: 11, opacity: 0.45, marginBottom: 4 }}>
        {item.source === 'contact' ? `Contact #${item.contact_id}` : `Deal #${item.deal_id}`}
        {' · '}
        {item.type}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.5 }}>
          Due {formatDate(item.follow_up_date)}
        </span>
        <button
          onClick={() => onMarkDone(item)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: 'transparent',
            border: `1px solid ${accentColor}`,
            borderRadius: 5,
            padding: '2px 8px',
            fontSize: 11,
            fontWeight: 600,
            color: accentColor,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          <CheckCircle2 size={11} />
          Mark done
        </button>
      </div>
    </div>
  )
}

function FollowUpsPanel({
  overdue,
  upcoming,
  onMarkDone,
}: {
  overdue: FollowUpItem[]
  upcoming: FollowUpItem[]
  onMarkDone: (item: FollowUpItem) => void
}) {
  const total = overdue.length + upcoming.length
  return (
    <div style={{ ...CARD, padding: '18px 20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 14,
        }}
      >
        <h3 style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.1px' }}>Follow-ups</h3>
        {total > 0 && <span style={{ fontSize: 11, opacity: 0.35 }}>{total} pending</span>}
      </div>
      <div style={{ overflowY: 'auto', maxHeight: 320 }}>
        {total === 0 && <div style={{ fontSize: 13, opacity: 0.4 }}>No pending follow-ups.</div>}
        {overdue.length > 0 && (
          <>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: ALERT,
                marginBottom: 8,
              }}
            >
              Overdue ({overdue.length})
            </div>
            {overdue.map((item) => (
              <FollowUpEntry
                key={`${item.source}-${item.id}`}
                item={item}
                isOverdue
                onMarkDone={onMarkDone}
              />
            ))}
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: PRIMARY_DARK,
                marginTop: overdue.length > 0 ? 14 : 0,
                marginBottom: 8,
              }}
            >
              Upcoming ({upcoming.length})
            </div>
            {upcoming.map((item) => (
              <FollowUpEntry
                key={`${item.source}-${item.id}`}
                item={item}
                isOverdue={false}
                onMarkDone={onMarkDone}
              />
            ))}
          </>
        )}
      </div>
    </div>
  )
}

// ── Dashboard page ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboard()
  const { mutate: markDone } = useMarkDone()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skeleton height={28} width={200} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={110} />
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr 1.4fr', gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={200} />
          ))}
        </div>
        <Skeleton height={260} />
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 12 }}>
          <Skeleton height={280} />
          <Skeleton height={280} />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return <div style={{ padding: 24, opacity: 0.5 }}>Failed to load dashboard data.</div>
  }

  // KPI computations
  const totalPipeline = data.pipeline_by_stage.reduce((s, d) => s + d.value, 0)
  const totalExpected = data.pipeline_by_stage.reduce((s, d) => s + d.expected_revenue, 0)
  const wonThisMonth = data.won_by_month.at(-1)?.count ?? 0
  const wonPrevMonth = data.won_by_month.at(-2)?.count ?? 0
  const revThisMonth = data.revenue_by_month.at(-1)?.revenue ?? 0
  const revPrevMonth = data.revenue_by_month.at(-2)?.revenue ?? 0

  // Chart data
  const revChartData = data.revenue_by_month.map((d) => ({
    month: formatShortMonth(d.month),
    revenue: d.revenue,
  }))

  const wonChartData = data.won_by_month.map((d) => ({
    month: formatShortMonth(d.month),
    count: d.count,
  }))

  const currentYear = new Date().getFullYear().toString()
  const ytdCumulative = data.revenue_by_month
    .filter((d) => d.month.startsWith(currentYear))
    .reduce<Array<{ month: string; cumulative: number }>>((acc, d) => {
      const prev = acc.at(-1)?.cumulative ?? 0
      return [...acc, { month: formatShortMonth(d.month), cumulative: prev + d.revenue }]
    }, [])
  const ytdTotal = ytdCumulative.at(-1)?.cumulative ?? 0

  const wonTrend = computeTrend(wonThisMonth, wonPrevMonth)
  const revTrend = computeTrend(revThisMonth, revPrevMonth)

  const gridStroke = isDark ? 'rgba(224,238,242,.08)' : 'rgba(7,59,76,.06)'
  const tickStyle = { fontSize: 10, fill: isDark ? 'rgba(224,238,242,.4)' : 'rgba(7,59,76,.4)' }

  return (
    <div>
      {/* Page header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.3px' }}>Dashboard</h1>
        <div style={{ fontSize: 13, opacity: 0.38, marginTop: 3 }}>
          {greet()} · {todayLabel()}
        </div>
      </div>

      {/* Row 1 — KPI strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <KpiTile
          label="Open Pipeline"
          value={money(totalPipeline)}
          hint={`${data.pipeline_by_stage.length} active stages`}
          accent={INFO}
        />
        <KpiTile
          label="Expected Revenue"
          value={money(totalExpected)}
          hint="value × probability"
          accent={PRIMARY}
        />
        <KpiTile
          label="Won This Month"
          value={String(wonThisMonth)}
          hint={`deal${wonThisMonth !== 1 ? 's' : ''} closed won`}
          accent={PRIMARY}
          trend={wonTrend}
        />
        <KpiTile
          label="Revenue This Month"
          value={money(revThisMonth)}
          accent={SECONDARY}
          trend={revTrend}
        />
      </div>

      {/* Row 2 — Charts */}
      <div
        style={{ display: 'grid', gridTemplateColumns: '3fr 2fr 1.4fr', gap: 12, marginBottom: 12 }}
      >
        {/* Revenue by month — line */}
        <div style={{ ...CARD, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: 10,
            }}
          >
            <h3 style={{ fontSize: 13, fontWeight: 700 }}>Revenue by Month</h3>
            <span style={{ fontSize: 11, opacity: 0.35 }}>Last 12 months</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: PRIMARY_DARK }}>
              {money(revThisMonth)}
            </span>
            <span style={{ fontSize: 11, opacity: 0.45 }}>this month</span>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={revChartData} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="month"
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tickFormatter={axisLabel}
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip content={<RevTooltip />} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke={PRIMARY}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue growth cumulative YTD — line */}
        <div style={{ ...CARD, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: 10,
            }}
          >
            <h3 style={{ fontSize: 13, fontWeight: 700 }}>Revenue Growth</h3>
            <span style={{ fontSize: 11, opacity: 0.35 }}>Cumulative YTD</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: PRIMARY_DARK }}>
              {money(ytdTotal)}
            </span>
            <span style={{ fontSize: 11, opacity: 0.45 }}>year to date</span>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={ytdCumulative} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="month" tick={tickStyle} tickLine={false} axisLine={false} />
              <YAxis
                tickFormatter={axisLabel}
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip content={<RevTooltip />} />
              <Line
                type="monotone"
                dataKey="cumulative"
                stroke={SECONDARY}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Deals won — bar */}
        <div style={{ ...CARD, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: 10,
            }}
          >
            <h3 style={{ fontSize: 13, fontWeight: 700 }}>Deals Won</h3>
            <span style={{ fontSize: 11, opacity: 0.35 }}>by month</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: PRIMARY_DARK }}>
              {wonThisMonth}
            </span>
            <span style={{ fontSize: 11, opacity: 0.45 }}>this month</span>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={wonChartData} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="month"
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                allowDecimals={false}
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                width={24}
              />
              <Tooltip content={<BarTooltip />} />
              <Bar dataKey="count" fill={TERTIARY} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3 — Pipeline funnel */}
      <div style={{ ...CARD, padding: '24px 28px 20px', marginBottom: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 22,
          }}
        >
          <h3 style={{ fontSize: 13, fontWeight: 700 }}>Open Pipeline</h3>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, opacity: 0.5 }}>
            {money(totalPipeline)} total · {money(totalExpected)} expected
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 28 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <FunnelSvg stages={data.pipeline_by_stage} />
          </div>
          <div
            style={{
              width: 220,
              flexShrink: 0,
              paddingLeft: 24,
              borderLeft: '1px solid var(--color-mist)',
            }}
          >
            {STAGE_ORDER.map((stageKey, i) => {
              const sd = data.pipeline_by_stage.find((s) => s.stage === stageKey)
              return (
                <div key={stageKey}>
                  {i > 0 && (
                    <div style={{ height: 1, background: 'var(--color-mist)', margin: '8px 0' }} />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        background: STAGE_COLORS[stageKey],
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{cap(stageKey)}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 15, paddingLeft: 16 }}>
                    {sd ? money(sd.value) : '—'}
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.4, paddingLeft: 16, marginTop: 1 }}>
                    {sd ? `exp. ${money(sd.expected_revenue)}` : ''}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Row 4 — Activity + Follow-ups */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 12 }}>
        <ActivityFeed items={data.recent_activity} />
        <FollowUpsPanel
          overdue={data.follow_ups.overdue}
          upcoming={data.follow_ups.upcoming}
          onMarkDone={(item) => markDone({ item })}
        />
      </div>
    </div>
  )
}
