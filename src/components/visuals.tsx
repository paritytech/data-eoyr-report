import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { SUMMIT_HOURS } from '../data/summitHours'

const SUMMIT_SECONDS = 18
const BERLIN_OFFSET = 2
const SUMMIT_LANES = [
  { i: 1, label: 'Accounts created', color: '#9FB3D4' },
  { i: 2, label: 'Names registered', color: '#D6C2A0' },
  { i: 3, label: 'Coin transfers', color: '#EDE9E3' },
] as const
const SUMMIT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const summitBerlin = (utcHour: string) => {
  const d = new Date(`${utcHour}:00:00Z`)
  d.setUTCHours(d.getUTCHours() + BERLIN_OFFSET)
  return d
}
const SUMMIT_SUM = [0, 1, 2, 3].map((i) => SUMMIT_HOURS.reduce((s, r) => s + (i ? (r[i] as number) : 0), 0))
const SUMMIT_MAX = SUMMIT_LANES.map(({ i }) => Math.max(...SUMMIT_HOURS.map((r) => r[i])))

export function SummitReplay() {
  const reduce = useReducedMotion()
  const block = useRef<HTMLDivElement | null>(null)
  const n = SUMMIT_HOURS.length
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const head = useRef(0)

  useEffect(() => {
    if (reduce) {
      head.current = n
      setT(n)
    }
  }, [reduce, n])
  useEffect(() => {
    const el = block.current
    if (!el || started || reduce) return
    const io = new IntersectionObserver(
      ([e]) => {
        const fit = Math.min(1, (e.rootBounds?.height ?? window.innerHeight) / (e.boundingClientRect.height || 1))
        if (e.intersectionRatio >= 0.95 * fit) {
          setStarted(true)
          setPlaying(true)
        }
      },
      { rootMargin: '-57px 0px 0px 0px', threshold: Array.from({ length: 41 }, (_, k) => k / 40) },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [started, reduce])
  useEffect(() => {
    if (!playing) return
    let id = 0
    let last: number | null = null
    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.max(0, (now - last) / 1000)
      last = now
      head.current = Math.min(n, Math.max(0, head.current + (dt / SUMMIT_SECONDS) * n))
      setT(head.current)
      if (head.current >= n) setPlaying(false)
      else id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, n])

  const whole = Math.min(n, Math.max(0, Math.floor(t)))
  const part = t - whole
  const total = (i: 1 | 2 | 3) => {
    let s = 0
    for (let k = 0; k < Math.min(whole, n); k++) s += SUMMIT_HOURS[k][i]
    if (whole < n) s += SUMMIT_HOURS[whole][i] * part
    return Math.round(s)
  }
  const at = summitBerlin(SUMMIT_HOURS[Math.min(n - 1, whole)][0])
  const clockDay = `${SUMMIT_DAYS[at.getUTCDay()]} ${at.getUTCDate()} June`
  const ended = t >= n
  const replay = () => {
    head.current = 0
    setT(0)
    setStarted(true)
    setPlaying(true)
  }
  const pct = (t / n) * 100

  return (
    <div ref={block} role="group" aria-label="The Web3 Summit, hour by hour" className="mx-auto grid w-full max-w-[60rem] gap-8 md:gap-10">
      <p className="sr-only">
        Over the two days of the Summit: {SUMMIT_SUM[1].toLocaleString('en-US')} accounts created, {SUMMIT_SUM[2].toLocaleString('en-US')} names registered and {SUMMIT_SUM[3].toLocaleString('en-US')} coin transfers.
      </p>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h3 className="text-balance font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.15] tracking-tight text-[color:var(--eo-fg)] lg:whitespace-nowrap">
          What attendees did in the Summit app, hour by hour
        </h3>
        <span aria-hidden className="pb-1 text-[15px] leading-none tabular-nums text-[color:var(--eo-fg2)] md:text-[16px]">
          {clockDay}
        </span>
      </div>

      <div aria-hidden className="grid gap-6 md:gap-7">
        {SUMMIT_LANES.map(({ i, label, color }, li) => (
          <div key={i} className="grid gap-3 border-t border-[color:var(--eo-line)] pt-4 md:grid-cols-[13rem_minmax(0,1fr)] md:items-end md:gap-10 md:pt-5">
            <div className="flex items-baseline gap-3 md:grid md:gap-1.5">
              <span className="font-serif text-[clamp(1.75rem,5.5vw,3rem)] leading-none tracking-tight tabular-nums text-[color:var(--eo-fg)]">{total(i).toLocaleString('en-US')}</span>
              <span className="flex items-center gap-2 text-[13px] leading-[1.4] text-[color:var(--eo-fg2)] md:text-[14px]">
                <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: color }} />
                {label}
              </span>
            </div>
            <div className="relative flex h-10 items-end gap-px border-b border-[color:var(--eo-line)] md:h-14 md:gap-[3px]">
              {SUMMIT_HOURS.map((r, k) => (
                <span
                  key={r[0]}
                  className="relative flex-1 origin-bottom rounded-t-[1.5px] transition-[transform,opacity] duration-300 ease-out"
                  style={{
                    height: `${r[i] ? Math.max(5, (r[i] / SUMMIT_MAX[li]) * 100) : 0}%`,
                    background: color,
                    opacity: k < t ? 1 : 0,
                    transform: k < t ? 'scaleY(1)' : 'scaleY(0.2)',
                  }}
                />
              ))}
              <span className="pointer-events-none absolute -bottom-1 -top-1 w-px bg-[color:var(--eo-fg)] transition-opacity duration-500" style={{ left: `${pct}%`, opacity: ended || t === 0 ? 0 : 0.7 }} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5">
        <div aria-hidden className="relative h-4 text-[12px] leading-none text-[color:var(--eo-fg3)] md:ml-[calc(13rem+2.5rem)]">
          {SUMMIT_HOURS.map((r, k) => {
            const d = summitBerlin(r[0])
            const first = k === 0 || d.getUTCHours() === 0
            return first ? (
              <span key={r[0]} className="absolute whitespace-nowrap" style={{ left: `${(k / n) * 100}%` }}>
                {d.getUTCDate()} June
              </span>
            ) : null
          })}
        </div>
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={replay}
            aria-label="Replay the two days"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[color:var(--eo-raise)] text-[color:var(--eo-fg)] transition-[filter] duration-200 hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--eo-fg)]"
          >
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
