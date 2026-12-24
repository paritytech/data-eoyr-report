import { useId, useState, type ReactNode } from 'react'
import type { Chapter } from '../content'
import { FramingTag, Reveal, StatBlock, rich } from './primitives'
import { Bars, ChartFrame, Columns, Facts, T, Tip, fmt, useWidth } from './charts'
import { SummitReplay } from './visuals'
import { BlockVessels } from './pictures'
import { SUMMIT_CHAINS } from '../data/summitLoad'
import {
  PARITY_OSS_ALL_REPOS,
  PARITY_OSS_DAILY,
  PARITY_OSS_MONTHLY,
  PARITY_OSS_TOTALS,
  POLKADOT_SDK,
} from '../data/parityOpenSource'
import { PARITY_OSS_2025 } from '../data/parityOpenSourceBaseline'
import {
  COMPARED,
  RELAY_DAYS,
  type Point,
} from '../data/network2026'

const SOURCE = 'data.parity.io, 1 January to 30 November 2026'
const SOURCE_BOTH = 'data.parity.io'

const pct1 = (n: number) => `${n.toFixed(1)}%`
const first = (s: readonly Point[]) => s[0]
const last = (s: readonly Point[]) => s[s.length - 1]

type DaySteps = readonly { from: number; strength: number }[]

const COMMIT_STEPS: DaySteps = [
  { from: 80, strength: 1 },
  { from: 55, strength: 0.74 },
  { from: 30, strength: 0.5 },
  { from: 1, strength: 0.3 },
  { from: 0, strength: 0.1 },
]
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FIRST_WEEKDAY = (new Date(Date.UTC(2026, 0, 1)).getUTCDay() + 6) % 7

function DayStrip({
  days,
  steps,
  rest,
  say,
  legend,
  what,
}: {
  days: readonly Point[]
  steps: DaySteps
  rest: 'lowest' | 'highest'
  say: (value: number) => string
  legend: readonly [string, string]
  what: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const weeks = Math.ceil((days.length + FIRST_WEEKDAY) / 7)
  const picked = days.reduce((a, d, i) => ((rest === 'lowest' ? d.value < days[a].value : d.value > days[a].value) ? i : a), 0)
  const shown = days[hover ?? picked]
  const strengthOf = (v: number) => steps.find((s) => v >= s.from)?.strength ?? steps[steps.length - 1].strength
  const monthStarts = days.reduce<{ label: string; week: number }[]>((acc, d, i) => {
    const month = d.label.split(' ')[1]
    if (!acc.some((m) => m.label === month)) acc.push({ label: month, week: Math.floor((i + FIRST_WEEKDAY) / 7) })
    return acc
  }, [])
  const cols = { gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }
  return (
    <div className="grid gap-3" onPointerLeave={() => setHover(null)}>
      <div aria-hidden className={`grid gap-[2px] ${T.micro}`} style={cols}>
        {monthStarts.map((m, i) => (
          <span key={m.label} className={i % 2 ? 'hidden sm:block' : undefined} style={{ gridColumnStart: m.week + 1, gridColumnEnd: 'span 4' }}>
            {MONTH_NAMES.includes(m.label) ? m.label : ''}
          </span>
        ))}
      </div>
      <div
        role="img"
        aria-label={`Each day from ${first(days).label} to ${last(days).label}, by ${what}. ${rest === 'lowest' ? 'Lowest' : 'Highest'}: ${days[picked].label}, ${say(days[picked].value)}.`}
        className="grid grid-flow-col grid-rows-7 gap-[2px]"
        style={cols}
      >
        {days.map((d, i) => (
          <span
            key={d.label}
            onPointerEnter={() => setHover(i)}
            onPointerDown={() => setHover(i)}
            className="aspect-square rounded-[2px]"
            style={{
              background: 'var(--eo-data)',
              opacity: strengthOf(d.value),
              gridRowStart: i === 0 ? FIRST_WEEKDAY + 1 : undefined,
              outline: hover === i ? '1.5px solid var(--eo-fg)' : undefined,
              outlineOffset: 1,
            }}
          />
        ))}
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 ${T.label}`}>
        <p aria-live="polite">
          <span className="text-[color:var(--eo-fg)]">{shown.label}</span>: {say(shown.value)}
          {hover === null && ` (${rest} day)`}
        </p>
        <p aria-hidden className="flex items-center gap-1.5">
          {legend[0]}
          {[...steps].reverse().map((s) => (
            <span key={s.from} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: 'var(--eo-data)', opacity: s.strength }} />
          ))}
          {legend[1]}
        </p>
      </div>
    </div>
  )
}

interface ComparedRow {
  label: string
  key: string
  format: (n: number) => string
  change: 'percent' | 'points' | 'days' | 'seconds' | 'none'
}

const signed = (n: number, digits: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)}${unit}`

function Compared({
  rows,
  note = 'The same period in each year: 1 January to 30 November.',
  values = COMPARED,
  source = SOURCE_BOTH,
}: {
  rows: readonly ComparedRow[]
  note?: string
  values?: Record<string, readonly [number, number]>
  source?: string
}) {
  return (
    <ChartFrame finding="2026 compared with 2025" note={note} source={source}>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className={T.micro}>
            <th scope="col" className="pb-2 font-normal" />
            <th scope="col" className="pb-2 pl-3 text-right font-normal">2025</th>
            <th scope="col" className="pb-2 pl-3 text-right font-normal">2026</th>
            <th scope="col" className="pb-2 pl-3 text-right font-normal">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const [before, now] = values[r.key]
            const change = r.change === 'percent' ? signed(((now - before) / before) * 100, 0, '%') : r.change === 'points' ? signed(now - before, 1, ' pts') : r.change === 'days' ? signed(now - before, 0, ' days') : r.change === 'seconds' ? signed(now - before, 3, ' s') : ''
            return (
              <tr key={r.key} className="border-t border-[color:var(--eo-line)]">
                <th scope="row" className="py-3 pr-2 text-[15px] font-normal leading-[1.4] text-[color:var(--eo-fg)]">{r.label}</th>
                <td className="py-3 pl-3 text-right text-[15px] tabular-nums text-[color:var(--eo-fg2)]">{r.format(before)}</td>
                <td className="py-3 pl-3 text-right text-[15px] font-medium tabular-nums text-[color:var(--eo-fg)]">{r.format(now)}</td>
                <td className="py-3 pl-3 text-right text-[13px] tabular-nums text-[color:var(--eo-fg2)]">{change}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </ChartFrame>
  )
}

export function RelayBlockProduction() {
  return (
    <ChartFrame finding="Six seconds, every day" note="Average time between relay chain blocks each day. The target is six seconds." source={SOURCE}>
      <BlockTimeDays days={RELAY_DAYS} />
    </ChartFrame>
  )
}

export function StakedOfAll({ staked, supply }: { staked: readonly Point[]; supply: readonly Point[] }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const data = staked.map((d, i) => ({ label: d.label, value: (d.value / supply[i].value) * 100 }))
  const n = data.length
  const phone = w < 560
  const height = phone ? 190 : 230
  const padL = 40
  const padR = phone ? 52 : 60
  const padT = 12
  const padB = 24
  const ticks = [0, 25, 50, 75, 100]
  const lo = 0
  const hi = 100
  const x = (i: number) => padL + (i / Math.max(1, n - 1)) * (w - padL - padR)
  const y = (v: number) => height - padB - ((v - lo) / (hi - lo)) * (height - padB - padT)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join('')
  const pct = (v: number) => `${v.toFixed(1)}%`
  const end = data[n - 1]
  const onMove = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - padL) / (w - padL - padR)) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }
  return (
    <div ref={ref} className="relative w-full min-w-0">
      <svg
        className="block touch-pan-y"
        width={w}
        height={height}
        role="img"
        aria-label={`The share of all DOT that was staked at each month's end: ${pct(data[0].value)} in December 2025, ${pct(end.value)} in November 2026, between ${pct(Math.min(...data.map((d) => d.value)))} and ${pct(Math.max(...data.map((d) => d.value)))} in between.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={t === lo ? 'var(--eo-line-strong)' : 'var(--eo-line)'} />
            <text x={0} y={y(t)} dominantBaseline="central" fontSize={12} fill="var(--eo-fg3)" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t}%
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--eo-data)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={d.label + i} cx={x(i)} cy={y(d.value)} r={hover === i ? 4.5 : 2.5} fill="var(--eo-data)" stroke={hover === i ? 'var(--eo-raise)' : 'none'} strokeWidth={2} />
        ))}
        <text x={x(n - 1) + 10} y={y(end.value)} dominantBaseline="central" fontSize={13} fontWeight={500} fill="var(--eo-fg)" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {pct(end.value)}
        </text>
        {data.map((d, i) => (
          <text key={'m' + d.label + i} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize={12} fill="var(--eo-fg3)" className={phone && i % 2 ? 'hidden' : undefined}>
            {d.label}
          </text>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={y(lo)} stroke="var(--eo-fg3)" strokeDasharray="2 3" />}
      </svg>
      {hover !== null && (
        <Tip x={x(hover)} y={y(data[hover].value)} w={w}>
          <span className="text-[color:var(--eo-fg3)]">{data[hover].label}</span> {pct(data[hover].value)} staked, {fmt.compact(staked[hover].value)} of {fmt.compact(supply[hover].value)}
        </Tip>
      )}
    </div>
  )
}

const OUTCOMES = [
  { key: 'approved', label: 'Approved', test: (o: string) => o === 'Approved' },
  { key: 'rejected', label: 'Rejected', test: (o: string) => o === 'Rejected' },
  { key: 'other', label: 'Timed Out or Cancelled', test: (o: string) => o !== 'Approved' && o !== 'Rejected' },
] as const

const OUTCOME_LOOK: Record<(typeof OUTCOMES)[number]['key'], { fill: string }> = {
  approved: { fill: 'var(--eo-data)' },
  rejected: { fill: 'color-mix(in srgb, var(--eo-data) 45%, var(--eo-bg))' },
  other: { fill: 'color-mix(in srgb, var(--eo-fg) 22%, var(--eo-bg))' },
}

export function ReferendaByMonth({ referenda }: { referenda: readonly (readonly [number, string, string, string])[] }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [hover, setHover] = useState<number | null>(null)
  const months = MONTH_NAMES.slice(0, 11).map((label, m) => {
    const inMonth = referenda.filter((r) => Number(r[1].slice(5, 7)) === m + 1)
    return { label, parts: OUTCOMES.map((o) => inMonth.filter((r) => o.test(r[2])).length), total: inMonth.length }
  })
  const totals = OUTCOMES.map((o) => referenda.filter((r) => o.test(r[2])).length)
  const phone = w < 560
  const height = phone ? 180 : 220
  const padT = 20
  const padB = 24
  const top = Math.max(...months.map((m) => m.total)) + 1
  const band = w / months.length
  const colW = Math.min(phone ? 18 : 36, band * 0.62)
  const y = (v: number) => height - padB - (v / top) * (height - padB - padT)
  return (
    <div ref={ref} className="relative grid w-full min-w-0 gap-4">
      <p className={`flex flex-wrap gap-x-5 gap-y-1.5 ${T.label}`}>
        {OUTCOMES.map((o, k) => (
          <span key={o.key} className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ background: OUTCOME_LOOK[o.key].fill }}
            />
            {o.label} <span className="tabular-nums text-[color:var(--eo-fg)]">{totals[k]}</span>
          </span>
        ))}
      </p>
      <svg
        className="block touch-pan-y"
        width={w}
        height={height}
        role="img"
        aria-label={`Referenda decided each month of 2026, from ${months[0].total} in January to ${months[months.length - 1].total} in November: ${totals[0]} approved, ${totals[1]} rejected and ${totals[2]} timed out or cancelled in all.`}
        onPointerLeave={() => setHover(null)}
      >
        <line x1={0} x2={w} y1={y(0)} y2={y(0)} stroke="var(--eo-line-strong)" />
        {months.map((m, i) => {
          const cx = band * i + band / 2
          let base = 0
          return (
            <g key={m.label} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} opacity={hover === null || hover === i ? 1 : 0.55}>
              <rect x={band * i} y={0} width={band} height={height} fill="transparent" />
              <clipPath id={`${gid}-${i}`}>
                <path d={`M${cx - colW / 2},${y(0)}V${y(m.total) + 3}Q${cx - colW / 2},${y(m.total)} ${cx - colW / 2 + 3},${y(m.total)}H${cx + colW / 2 - 3}Q${cx + colW / 2},${y(m.total)} ${cx + colW / 2},${y(m.total) + 3}V${y(0)}Z`} />
              </clipPath>
              <g clipPath={`url(#${gid}-${i})`}>
                {m.parts.map((v, k) => {
                  if (!v) return null
                  const y0 = y(base + v)
                  const h = y(base) - y0
                  base += v
                  return <rect key={k} x={cx - colW / 2} y={y0} width={colW} height={h} fill={OUTCOME_LOOK[OUTCOMES[k].key].fill} />
                })}
              </g>
              <text x={cx} y={y(m.total) - 6} textAnchor="middle" fontSize={12} fill="var(--eo-fg2)" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {m.total}
              </text>
              <text x={cx} y={height - 6} textAnchor="middle" fontSize={12} fill="var(--eo-fg3)" className={phone && i % 2 ? 'hidden' : undefined}>
                {m.label}
              </text>
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <Tip x={band * hover + band / 2} y={y(months[hover].total) + 40} w={w}>
          <span className="text-[color:var(--eo-fg3)]">{months[hover].label}</span> {months[hover].parts[0]} approved, {months[hover].parts[1]} rejected, {months[hover].parts[2]} timed out or cancelled
        </Tip>
      )}
    </div>
  )
}

const seconds2 = (n: number) => `${n.toFixed(2)} s`

function BlockTimeDays({ days }: { days: readonly Point[] }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const data = days.map((d) => ({ label: d.label, value: 600 / d.value }))
  const phone = w < 560
  const height = phone ? 180 : 220
  const ticks = [6, 6.1, 6.2]
  const lo = ticks[0]
  const hi = Math.max(ticks[ticks.length - 1], ...data.map((d) => d.value))
  const padL = 44
  const padR = 8
  const padT = 10
  const padB = 24
  const x = (i: number) => padL + (i / Math.max(1, data.length - 1)) * (w - padL - padR)
  const y = (v: number) => height - padB - ((v - lo) / (hi - lo)) * (height - padB - padT)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join('')
  const area = `${path}L${x(data.length - 1)},${y(lo)}L${x(0)},${y(lo)}Z`
  const slowest = data.reduce((a, d, i) => (d.value > data[a].value ? i : a), 0)
  const months = data.reduce<{ label: string; i: number }[]>((acc, d, i) => {
    const m = d.label.split(' ')[1]
    if (!acc.some((a) => a.label === m)) acc.push({ label: m, i })
    return acc
  }, [])
  const onMove = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - padL) / (w - padL - padR)) * (data.length - 1))
    setHover(Math.max(0, Math.min(data.length - 1, i)))
  }
  const mean = data.reduce((s, d) => s + d.value, 0) / data.length
  return (
    <div ref={ref} className="relative w-full min-w-0">
      <svg
        className="block touch-pan-y"
        width={w}
        height={height}
        role="img"
        aria-label={`Each day from ${first(days).label} to ${last(days).label}, the relay chain's average time between blocks stayed between ${seconds2(Math.min(...data.map((d) => d.value)))} and ${seconds2(data[slowest].value)}, ${seconds2(mean)} on average. Slowest: ${data[slowest].label}.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--eo-data)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--eo-data)" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={t === lo ? 'var(--eo-line-strong)' : 'var(--eo-line)'} />
            <text x={0} y={y(t)} dominantBaseline="central" fontSize={12} fill="var(--eo-fg3)" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t.toFixed(1)} s
            </text>
          </g>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={path} fill="none" stroke="var(--eo-data)" strokeWidth={1.5} strokeLinejoin="round" />
        {months.map((m, k) => (
          <text key={m.label} x={x(m.i)} y={height - 6} fontSize={12} fill="var(--eo-fg3)" className={phone && k % 2 ? 'hidden' : undefined}>
            {m.label}
          </text>
        ))}
        {hover === null && (
          <g>
            <circle cx={x(slowest)} cy={y(data[slowest].value)} r={3} fill="var(--eo-data)" />
            <text x={x(slowest) + 8} y={y(data[slowest].value)} dominantBaseline="central" fontSize={12} fill="var(--eo-fg2)" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {data[slowest].label}, {seconds2(data[slowest].value)}
            </text>
          </g>
        )}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={y(lo)} stroke="var(--eo-fg3)" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r={4} fill="var(--eo-data)" stroke="var(--eo-raise)" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hover !== null && (
        <Tip x={x(hover)} y={y(data[hover].value)} w={w}>
          <span className="text-[color:var(--eo-fg3)]">{data[hover].label}</span> {seconds2(data[hover].value)}
        </Tip>
      )}
    </div>
  )
}

interface Layout {
  hero: number
  rule?: boolean
  signature: ReactNode
  wide?: ReactNode
  figures: ReactNode[]
}

const LAYOUT: Record<string, Layout> = {}

const OSS_SOURCE = 'GitHub, public repositories of the paritytech organisation, 1 January to 30 November 2026'
const OSS_RULE = 'Commits by people on each repository’s default branch. Automated and merge commits are excluded.'
const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]}`
const OSS_DAYS: readonly Point[] = PARITY_OSS_DAILY.map((d) => ({ label: day(d.date), value: d.commits }))

const OSS_REPOS: readonly Point[] = PARITY_OSS_ALL_REPOS.slice()
  .sort((x, y) => y.commits - x.commits)
  .slice(0, 12)
  .map((r) => ({ label: r.name, value: r.commits }))

LAYOUT.open = {
  hero: 0,
  signature: (
    <ChartFrame finding="Commits per day" note={`Each cell is one day. ${OSS_RULE}`} source={OSS_SOURCE}>
      <DayStrip
        days={OSS_DAYS}
        steps={COMMIT_STEPS}
        rest="highest"
        say={(v) => `${fmt.int(v)} ${v === 1 ? 'commit' : 'commits'}`}
        legend={['None', '80 or more']}
        what="the number of commits"
      />
    </ChartFrame>
  ),
  figures: [
    <ChartFrame key="month" finding="Commits per month" note="All 166 repositories." source={OSS_SOURCE}>
      <Columns data={PARITY_OSS_MONTHLY.map((m) => ({ label: m.label, value: m.commits }))} valueLabel="Commits" flat />
    </ChartFrame>,
    <ChartFrame
      key="repos"
      finding="Most active repositories"
      note="The twelve repositories with the most commits in 2026."
      source={OSS_SOURCE}
    >
      <Bars rows={OSS_REPOS} />
    </ChartFrame>,
    <Compared
      key="compared"
      source="GitHub, public repositories of the paritytech organisation"
      note="1 January to 30 November in each year, counted on the repositories that are public today."
      values={{
        repos: [PARITY_OSS_2025.reposActive, PARITY_OSS_TOTALS.reposActive],
        commits: [PARITY_OSS_2025.commits, PARITY_OSS_TOTALS.commits],
        authors: [PARITY_OSS_2025.authors, PARITY_OSS_TOTALS.authors],
        prs: [PARITY_OSS_2025.mergedPrs, PARITY_OSS_TOTALS.mergedPrs],
        sdkCommits: [PARITY_OSS_2025.sdkCommits, POLKADOT_SDK.commits],
        sdkAuthors: [PARITY_OSS_2025.sdkAuthors, POLKADOT_SDK.authors],
      }}
      rows={[
        { label: 'Repositories with commits', key: 'repos', format: fmt.int, change: 'percent' },
        { label: 'Commits', key: 'commits', format: fmt.int, change: 'percent' },
        { label: 'People who made a commit', key: 'authors', format: fmt.int, change: 'percent' },
        { label: 'Pull requests merged', key: 'prs', format: fmt.int, change: 'percent' },
        { label: 'Commits to polkadot-sdk', key: 'sdkCommits', format: fmt.int, change: 'percent' },
        { label: 'People who made a commit to polkadot-sdk', key: 'sdkAuthors', format: fmt.int, change: 'percent' },
      ]}
    />,
  ],
}

const SUMMIT_SOURCE = 'Web3 Summit test networks, 18 and 19 June 2026'
const people = SUMMIT_CHAINS[0]

LAYOUT.summit = {
  hero: 0,
  rule: true,
  signature: (
    <ChartFrame
      finding="Compute budget used per block on the test People chain"
      note="Each outline is one block’s whole compute budget. The filled part was used and the rest was headroom."
      source={SUMMIT_SOURCE}
    >
      <BlockVessels
        items={[
          { label: 'Average block', value: people.capacity.average },
          { label: '99% of blocks used this or less', value: people.capacity.p99 },
          { label: 'Busiest block', value: people.capacity.busiest },
        ]}
      />
      <div className="border-t border-[color:var(--eo-line)] pt-7">
        <h4 className={`mb-1.5 ${T.title}`}>Results by chain</h4>
        <p className={`mb-5 max-w-[62ch] ${T.caption}`}>Each chain is reported separately. Transactions exclude the entries every block carries.</p>
        <Facts
          rows={SUMMIT_CHAINS.map((c) => [
            c.chain,
            `${fmt.int(c.transactions)} transactions in ${fmt.int(c.blocks)} blocks, ${c.failed ? `${fmt.int(c.failed)} failed` : 'none failed'}. Busiest block: ${pct1(c.capacity.busiest)} of its compute budget.`,
          ])}
        />
      </div>
    </ChartFrame>
  ),
  wide: <SummitReplay />,
  figures: [],
}

export function NetworkSection({ chapter }: { chapter: Chapter }) {
  const layout = LAYOUT[chapter.id]
  if (!layout) return null
  const stats = chapter.stats ?? []
  const hero = stats[layout.hero]
  const others = stats.filter((s, i) => i !== layout.hero && s.value != null)
  return (
    <section className="relative mx-auto -mt-[31svh] grid max-w-container-standard gap-16 px-4 pb-24 md:-mt-[24svh] md:gap-24 md:px-12 md:pb-36">
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-12">
        <Reveal className="grid content-start gap-6 lg:col-span-5">
          {chapter.link && <p className="max-w-[40ch] text-pretty text-[15px] leading-[1.5] text-[color:var(--eo-fg3)] md:text-[16px]">{chapter.link}</p>}
          <p className="max-w-[24ch] text-pretty font-serif text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.2] tracking-tight text-[color:var(--eo-fg2)] [&_strong]:font-normal [&_strong]:text-[color:var(--eo-fg)]">
            {rich(chapter.body)}
          </p>
          {chapter.prose?.map((p, i) => (
            <p key={i} className="max-w-[58ch] text-pretty text-[16px] leading-[1.65] text-[color:var(--eo-fg2)] md:text-[17px] [&_strong]:font-medium [&_strong]:text-[color:var(--eo-fg)]">
              {rich(p)}
            </p>
          ))}
        </Reveal>
        <div className="grid min-w-0 content-start gap-10 lg:col-span-7">
          {hero && <StatBlock stat={hero} />}
          <Reveal>{layout.signature}</Reveal>
        </div>
      </div>

      {others.length === 0 && layout.rule && <div aria-hidden className="border-t border-[color:var(--eo-line)]" />}
      {others.length > 0 && (
        <Reveal className="grid gap-6 border-t border-[color:var(--eo-line)] pt-8">
          <div className={`grid gap-x-12 gap-y-10 ${others.length === 1 ? '' : others.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {others.map((stat) => (
              <StatBlock key={stat.label} stat={stat} inDive />
            ))}
          </div>
          <div>
            <FramingTag framing={others[0].framing} />
          </div>
        </Reveal>
      )}

      {layout.wide && <Reveal>{layout.wide}</Reveal>}

      {layout.figures.length > 0 && (
        <div className="grid gap-x-16 gap-y-16 lg:grid-cols-2 [&>*]:min-w-0 lg:[&>*:last-child:nth-child(odd)]:col-span-2">
          {layout.figures.map((figure, i) => (
            <Reveal key={i}>{figure}</Reveal>
          ))}
        </div>
      )}
    </section>
  )
}
