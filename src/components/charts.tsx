import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export const T = {
  title: 'font-sans text-[16px] font-medium leading-[1.3] tracking-normal text-[color:var(--eo-fg)] md:text-[17px]',
  body: 'text-pretty text-[15px] leading-[1.55] text-[color:var(--eo-fg)] md:text-[16px]',
  caption: 'text-pretty text-[14px] leading-[1.5] text-[color:var(--eo-fg2)]',
  label: 'text-[13px] leading-[1.4] text-[color:var(--eo-fg2)]',
  micro: 'text-[12px] leading-[1.4] text-[color:var(--eo-fg3)]',
  figure: 'text-[28px] font-medium leading-none tracking-tight tabular-nums text-[color:var(--eo-fg)] md:text-[32px]',
}

const FG = 'var(--eo-fg)'
const DATA = 'var(--eo-data)'
const MUTED = 'var(--eo-fg3)'
const GRID = 'var(--eo-line)'

const sig = (x: number) => String(parseFloat(x.toPrecision(3)))

export const fmt = {
  int: (n: number) => Math.round(n).toLocaleString('en-US'),
  compact: (n: number) =>
    n >= 1e9 ? `${sig(n / 1e9)}B` : n >= 1e6 ? `${sig(n / 1e6)}M` : n >= 1e4 ? `${sig(n / 1e3)}K` : Math.round(n).toLocaleString('en-US'),
  pct: (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)}%`,
  month: (m: string) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m.slice(5, 7)) - 1],
  day: (d: string) => `${Number(d.slice(8, 10))} ${fmt.month(d.slice(0, 7))}`,
}

function niceTicks(max: number, count = 3): number[] {
  if (max <= 0) return [0]
  const raw = max / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const top = Math.ceil(max / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

function fit(height: number, width: number) {
  return width < 560 ? Math.round(height * 0.8) : height
}

function consistent(format: (n: number) => string, values: readonly number[]) {
  if (format === fmt.int || format === fmt.compact) return Math.max(0, ...values) >= 1e4 ? fmt.compact : fmt.int
  if (format === fmt.pct) {
    const d = values.some((v) => v > 0 && v < 10) ? 1 : 0
    return (v: number) => (v > 0 && v < 0.1 ? '<0.1%' : `${v.toFixed(d)}%`)
  }
  return format
}

function tickLabel(t: number, ticks: readonly number[]) {
  return ticks.every((x) => Number.isInteger(x)) ? fmt.compact(t) : String(parseFloat(t.toFixed(2)))
}

export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null)
  const [w, setW] = useState(320)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export const SOURCE_LINK = 'underline decoration-[color:var(--eo-line-strong)] underline-offset-2 transition-colors hover:text-[color:var(--eo-fg)] hover:decoration-[color:var(--eo-fg2)]'

const NAMED: readonly (readonly [string, string])[] = [
  ['Polkadot OpenGov referenda', 'https://polkadot.subsquare.io/referenda'],
  ['public repositories of the paritytech organisation', 'https://github.com/paritytech'],
]
const ADDRESS = /\b((?:[a-z0-9-]+\.)+(?:com|io|network|org|xyz|dev)(?:\/[^\s,;)]*)?)/g

export function linkSources(text: string): ReactNode {
  type Piece = string | { text: string; href: string }
  let pieces: Piece[] = [text]
  const split = (find: RegExp | string, href: (m: string) => string) => {
    pieces = pieces.flatMap((p) => {
      if (typeof p !== 'string') return [p]
      const out: Piece[] = []
      let last = 0
      const re = typeof find === 'string' ? new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : new RegExp(find.source, 'g')
      for (const m of p.matchAll(re)) {
        const at = m.index ?? 0
        if (at > last) out.push(p.slice(last, at))
        out.push({ text: m[0], href: href(m[0]) })
        last = at + m[0].length
      }
      if (last < p.length) out.push(p.slice(last))
      return out
    })
  }
  for (const [name, href] of NAMED) split(name, () => href)
  split(ADDRESS, (a) => `https://${a}`)
  if (pieces.length === 1 && typeof pieces[0] === 'string') return text
  return pieces.map((p, k) =>
    typeof p === 'string' ? (
      p
    ) : (
      <a key={k} className={SOURCE_LINK} href={p.href} target="_blank" rel="noreferrer">
        {p.text}
      </a>
    ),
  )
}

export function ChartFrame({
  finding,
  note,
  source,
  children,
}: {
  finding: string
  note?: ReactNode
  tier?: 'hero' | 'lead' | 'support' | 'foot'
  source?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="grid gap-5 border-t border-[color:var(--eo-line)] pt-7 md:gap-6 md:pt-9">
      {(finding || note) && (
        <header className="grid max-w-[62ch] gap-1.5">
          {finding && <h4 className={T.title}>{finding}</h4>}
          {note && <p className={T.caption}>{note}</p>}
        </header>
      )}
      {children}
      {source && <p className={T.micro}>Source: {typeof source === 'string' ? linkSources(source) : source}.</p>}
    </section>
  )
}

export function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 70), w - 70)
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-[color:var(--eo-line-strong)] bg-[color:var(--eo-bg)] px-2.5 py-1.5 text-[12px] text-[color:var(--eo-fg)] shadow-lg"
      style={{ left, top: y - 8 }}
    >
      {children}
    </div>
  )
}

export interface Datum {
  label: string
  value: number
  part?: number
}

export function Columns({
  data,
  height = 200,
  format = fmt.int,
  labelEvery = 1,
  shapes = false,
  flat = false,
  partLabel,
  valueLabel = 'Value',
  axisLabel,
  inPanel = false,
}: {
  data: readonly Datum[]
  height?: number
  format?: (n: number) => string
  labelEvery?: number
  shapes?: boolean
  flat?: boolean
  partLabel?: string
  valueLabel?: string
  axisLabel?: string
  inPanel?: boolean
}) {
  const [ref, w] = useWidth<HTMLDivElement>()
  height = fit(height, w)
  const [hover, setHover] = useState<number | null>(null)
  const total = (d: Datum) => d.value + (d.part ?? 0)
  const max = Math.max(...data.map(total), 1)
  const f = consistent(format, data.map(total))
  const direct = !shapes && data.length <= 12
  const bare = shapes || direct
  const ticks = bare ? [0] : niceTicks(max)
  const top = bare ? max : ticks[ticks.length - 1]
  const padL = bare ? 0 : 40
  const padB = 24
  const plotW = w - padL
  const band = plotW / data.length
  const bw = Math.max(1.5, Math.min(28, band * 0.7))
  const r = bw < 6 ? 1 : Math.min(3, bw / 2)
  const y = (v: number) => height - padB - (v / top) * (height - padB - (direct ? 20 : 8))
  const peak = data.reduce((a, d, i) => (total(d) > total(data[a]) ? i : a), 0)
  const cx = (i: number) => padL + band * i + band / 2
  const shown = new Set<number>([0, data.length - 1])
  let prev = cx(0)
  for (let i = labelEvery; i < data.length - 1; i += labelEvery) {
    if (cx(i) - prev > 56 && cx(data.length - 1) - cx(i) > 56) {
      shown.add(i)
      prev = cx(i)
    }
  }

  return (
    <div ref={ref} className="relative w-full min-w-0" onPointerLeave={() => setHover(null)}>
      {!shapes && !inPanel && (axisLabel ?? valueLabel) !== 'Value' && <p className={`mb-3 ${T.micro}`}>{axisLabel ?? valueLabel}</p>}
      <svg width={w} height={height} className="block" role="img" aria-label={flat ? `${axisLabel ?? valueLabel} over ${data.length} periods` : `${axisLabel ?? valueLabel} per ${data.length} periods; highest ${data[peak]?.label}`}>
        {!bare &&
          ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--eo-line-strong)' : GRID} />
              {t > 0 && (
                <text x={0} y={y(t)} dominantBaseline="central" fontSize={12} fill={MUTED} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {tickLabel(t, ticks)}
                </text>
              )}
            </g>
          ))}
        {bare && <line x1={0} x2={w} y1={y(0)} y2={y(0)} stroke="var(--eo-line-strong)" />}
        {data.map((d, i) => {
          const hMain = y(0) - y(d.value)
          const hPart = d.part ? y(0) - y(d.part) : 0
          const last = i === data.length - 1
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={padL + band * i} y={0} width={band} height={height} fill="transparent" />
              {d.value > 0 && (
                <ColumnRect
                  x={cx(i) - bw / 2}
                  y={y(d.value)}
                  w={bw}
                  h={hMain}
                  r={d.part ? 0 : r}
                  fill={DATA}
                  opacity={(hover === null || hover === i ? 1 : 0.45) * (direct && !flat && i !== peak ? 0.5 : 1)}
                />
              )}
              {hPart > 0 && (
                <ColumnRect x={cx(i) - bw / 2} y={y(d.value) - hPart - (hMain > 0 ? 2 : 0)} w={bw} h={hPart} r={r} fill={DATA} opacity={(hover === null || hover === i ? 1 : 0.45) * 0.4} />
              )}
              {shown.has(i) && (
                <text
                  x={i === 0 ? padL + band * i + (band - bw) / 2 : last ? cx(i) + bw / 2 : cx(i)}
                  y={height - 6}
                  textAnchor={i === 0 ? 'start' : last ? 'end' : 'middle'}
                  fontSize={12}
                  fill={MUTED}
                >
                  {d.label}
                </text>
              )}
              {!shapes && (direct || (i === peak && hover === null && !flat)) && (
                <text x={cx(i)} y={y(total(d)) - 7} textAnchor="middle" fontSize={12} fontWeight={500} fill={i === peak || flat ? FG : MUTED} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {f(total(d))}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {partLabel && data.some((d) => d.part) && (
        <ul role="list" className={`mt-4 flex flex-wrap gap-x-6 gap-y-1.5 ${T.label}`}>
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: DATA }} />
            {valueLabel}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] opacity-40" style={{ background: DATA }} />
            {partLabel}
          </li>
        </ul>
      )}
      {hover !== null && data[hover] && (
        <Tip x={cx(hover)} y={y(total(data[hover]))} w={w}>
          <span className="text-[color:var(--eo-fg3)]">{data[hover].label}</span>{' '}
          {shapes ? '' : f(data[hover].value)}
          {!shapes && data[hover].part !== undefined && (
            <span className="text-[color:var(--eo-fg3)]">
              {' '}
              · {partLabel} {f(data[hover].part ?? 0)}
            </span>
          )}
        </Tip>
      )}
    </div>
  )
}

function ColumnRect({ x, y, w, h, r, fill, opacity }: { x: number; y: number; w: number; h: number; r: number; fill: string; opacity: number }) {
  if (h <= 0) return null
  const rr = Math.min(r, h)
  return (
    <path
      d={`M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`}
      fill={fill}
      opacity={opacity}
      style={{ transition: 'opacity .2s' }}
    />
  )
}

export function Bars({
  rows,
  format = fmt.int,
  max,
  tick,
  stacked = false,
}: {
  rows: readonly { label: string; value: number; tick?: number; note?: string }[]
  format?: (n: number) => string
  max?: number
  tick?: string
  stacked?: boolean
}) {
  const top = max ?? Math.max(...rows.map((r) => Math.max(r.value, r.tick ?? 0)), 1)
  const f = consistent(format, rows.map((r) => r.value))
  const notes = rows.some((r) => r.note)
  if (stacked)
    return (
      <div className="grid gap-3.5">
        {rows.map((r) => (
          <div key={r.label} className="grid gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className={`min-w-0 ${T.label}`}>{r.label}</span>
              <span className="text-[13px] font-medium tabular-nums text-[color:var(--eo-fg)]">{f(r.value)}</span>
            </span>
            <span className="relative h-2 rounded-full bg-[color:var(--eo-line)]">
              {r.value > 0 && <span className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--eo-data)]" style={{ width: `max(3px, ${Math.min(100, (r.value / top) * 100)}%)` }} />}
            </span>
          </div>
        ))}
      </div>
    )
  return (
    <div className="grid gap-4">
      <div className="grid items-center gap-x-4 gap-y-3.5" style={{ gridTemplateColumns: `fit-content(42%) minmax(0, 1fr) auto${notes ? ' auto' : ''}` }}>
        {rows.map((r) => (
          <Fragment key={r.label}>
            <span className={`min-w-0 truncate ${T.label}`} title={r.label}>
              {r.label}
            </span>
            <span className="relative h-2 rounded-full bg-[color:var(--eo-line)]">
              {r.value > 0 && <span className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--eo-data)]" style={{ width: `max(3px, ${Math.min(100, (r.value / top) * 100)}%)` }} />}
              {r.tick !== undefined && (
                <span title={tick} className="absolute -top-[3px] h-[14px] w-[2px] -translate-x-1/2 rounded-full bg-[color:var(--eo-fg)]" style={{ left: `${Math.min(100, (r.tick / top) * 100)}%` }} />
              )}
            </span>
            <span className="text-right text-[13px] font-medium tabular-nums text-[color:var(--eo-fg)]">{f(r.value)}</span>
            {notes && <span className={T.micro}>{r.note?.replace(/^·\s*/, '') ?? ''}</span>}
          </Fragment>
        ))}
      </div>
      {tick && rows.some((r) => r.tick !== undefined) && (
        <p className={`flex items-center gap-2 ${T.micro}`}>
          <span aria-hidden className="h-3 w-[2px] rounded-full bg-[color:var(--eo-fg)]" />
          {tick}
        </p>
      )}
    </div>
  )
}

export function Facts({ rows }: { rows: readonly [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid max-w-[44rem]">
      {rows.map(([k, v], i) => (
        <div key={i} className="grid gap-0.5 border-t border-[color:var(--eo-line)] py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-6">
          <dt className="text-[15px] leading-[1.45] text-[color:var(--eo-fg)] md:text-[16px]">{k}</dt>
          <dd className="text-pretty text-[15px] leading-[1.45] text-[color:var(--eo-fg2)] md:text-[16px]">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
