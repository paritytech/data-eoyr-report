import { useLayoutEffect, useRef, useState } from 'react'
import { T, fmt } from './charts'

const DATA = 'var(--eo-data)'

function useWidth<E extends HTMLElement>(): [React.RefObject<E | null>, number] {
  const ref = useRef<E | null>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export function BlockVessels({ items }: { items: readonly { label: string; value: number }[] }) {
  return (
    <div className="grid grid-cols-3 gap-4 sm:gap-8" role="img" aria-label={items.map((v) => `${v.label}: ${v.value.toFixed(1)}% of a block’s compute budget`).join('; ')}>
      {items.map((v) => (
        <div key={v.label} className="grid content-start gap-3">
          <span className="font-serif text-[clamp(1.5rem,3.4vw,2.4rem)] leading-none tracking-tight text-[color:var(--eo-fg)]">{v.value.toFixed(1)}%</span>
          <div className="relative h-44 overflow-hidden rounded-[3px] border border-[color:var(--eo-line-strong)] bg-[color:var(--eo-raise)]">
            <div className="absolute inset-x-0 bottom-0" style={{ height: `max(2px, ${v.value}%)`, background: DATA }} />
          </div>
          <span className={T.label}>{v.label}</span>
        </div>
      ))}
    </div>
  )
}

export function CoreDots({ sales }: { sales: readonly { label: string; value: number; part: number }[] }) {
  const renewed = sales.reduce((s, x) => s + x.value, 0)
  const bought = sales.reduce((s, x) => s + x.part, 0)
  const [ref, w] = useWidth<HTMLDivElement>()
  const gap = 3
  const across = 6
  const span = (d: number) => across * d + (across - 1) * gap
  const fits = (d: number) => 12 * span(d) + 11 * 12 <= w
  const cols = fits(6) ? 12 : 6
  const dot = cols === 12 ? (fits(7) ? 7 : 6) : w >= 600 ? 7 : 6
  const width = span(dot)
  const rows = Array.from({ length: Math.ceil(sales.length / cols) }, (_, r) => sales.slice(r * cols, r * cols + cols))
  return (
    <div ref={ref} className="grid gap-6">
      <ul role="list" className={`flex flex-wrap gap-x-6 gap-y-1.5 ${T.label}`}>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: DATA }} />
          Bought on the open market: {fmt.int(bought)}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full opacity-[0.35]" style={{ background: DATA }} />
          Renewed: {fmt.int(renewed)}
        </li>
      </ul>
      <div className="grid gap-8" role="img" aria-label={`${sales.length} sales. ${renewed} cores renewed and ${bought} bought on the open market in all.`}>
        {rows.map((row, r) => (
          <div key={r} className="grid">
            <div className="grid items-end gap-x-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {row.map((s) => (
                <div key={s.label} className="flex flex-wrap-reverse content-start" style={{ width, gap }}>
                  {Array.from({ length: s.value + s.part }, (_, i) => (
                    <span key={i} className="rounded-full" style={{ width: dot, height: dot, background: DATA, opacity: i < s.value ? 0.35 : 1 }} />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-2 h-px bg-[color:var(--eo-line-strong)]" />
            <div className="mt-2 grid gap-x-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {row.map((s) => (
                <span key={s.label} className="grid gap-0.5">
                  <span className="text-[13px] font-medium tabular-nums text-[color:var(--eo-fg)]">{s.value + s.part}</span>
                  <span className={`${T.micro} whitespace-nowrap`}>{s.label}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
