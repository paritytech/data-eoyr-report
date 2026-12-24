import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { T } from './charts'

const OUT = [0.16, 1, 0.3, 1] as const

export interface FlowNode {
  id: string
  name: string
  role: string
  color: string
  icon: (size: number) => ReactNode
}
export interface FlowLink {
  a: string
  b: string
  color: string
  label: string
}
export interface FlowBeat {
  part: string
  leg?: { from: string; to: string; back: boolean; color: string }
  tag?: { on: string; text: string; color: string }
  say: string
  ms: number
}
export interface FlowConfig {
  nodes: readonly FlowNode[]
  links: readonly FlowLink[]
  beats: readonly FlowBeat[]
  groups: readonly (readonly [string, string])[]
  ariaLabel: string
}

export function usePlayer(beats: readonly { ms: number }[], start: boolean) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [spent, setSpent] = useState(0)
  const [since, setSince] = useState(0)
  useEffect(() => {
    if (!start && playing) {
      setSpent((x) => Math.min(beats[i].ms, x + performance.now() - since))
      setPlaying(false)
    }
  }, [start, playing, i, since, beats])
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      if (i === beats.length - 1) {
        setPlaying(false)
        setSpent(beats[i].ms)
        return
      }
      setI(i + 1)
      setSpent(0)
      setSince(performance.now())
    }, Math.max(0, beats[i].ms - spent))
    return () => window.clearTimeout(id)
  }, [i, playing, spent, beats])
  const go = (k: number) => {
    setI(k)
    setSpent(0)
    setSince(performance.now())
    setPlaying(true)
  }
  const ended = !playing && i === beats.length - 1 && spent >= beats[i].ms
  return {
    i,
    playing,
    spent,
    toggle: () => {
      if (ended) return go(0)
      if (playing) {
        setSpent((x) => Math.min(beats[i].ms, x + performance.now() - since))
        setPlaying(false)
      } else {
        setSince(performance.now())
        setPlaying(true)
      }
    },
    restart: () => go(0),
    go,
  }
}
export type Player = ReturnType<typeof usePlayer>

const ROUND = 'grid h-10 w-10 place-items-center rounded-full text-[color:var(--eo-fg)] transition-colors hover:bg-[color:color-mix(in_srgb,var(--eo-fg)_14%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--eo-fg)]'

export function Controls({ p, beats, groups }: { p: Player; beats: readonly { part: string; ms: number }[]; groups: FlowConfig['groups'] }) {
  const label = (part: string) => groups.find(([g]) => g === part)?.[1] ?? ''
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'} className={ROUND} style={{ background: 'color-mix(in srgb, var(--eo-fg) 8%, transparent)' }}>
        <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          {p.playing ? (
            <>
              <rect x="3" y="2.5" width="2.6" height="9" rx="0.8" />
              <rect x="8.4" y="2.5" width="2.6" height="9" rx="0.8" />
            </>
          ) : (
            <path d="M4 2.6v8.8c0 .5.5.8.9.5l6.6-4.4a.6.6 0 000-1L4.9 2.1c-.4-.3-.9 0-.9.5z" />
          )}
        </svg>
      </button>
      <button type="button" onClick={p.restart} aria-label="Restart" className={ROUND} style={{ background: 'color-mix(in srgb, var(--eo-fg) 8%, transparent)' }}>
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
      <div className="ml-2 flex items-end gap-4 md:gap-5" role="group" aria-label="Steps">
        {groups.map(([part, name]) => (
          <div key={part} className="grid gap-1">
            <span className={`text-[11px] leading-none transition-colors ${beats[p.i].part === part ? 'text-[color:var(--eo-fg)]' : 'text-[color:var(--eo-fg3)]'}`}>{name || ' '}</span>
            <div className="flex items-center gap-1">
              {beats
                .map((_, k) => k)
                .filter((k) => beats[k].part === part)
                .map((k) => (
                  <button key={k} type="button" onClick={() => p.go(k)} aria-label={`Step ${k + 1}${label(part) ? `: ${label(part)}` : ''}`} aria-current={k === p.i ? 'step' : undefined} className="group grid h-6 place-items-center px-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--eo-fg)]">
                    <span className="relative block h-[3px] w-5 overflow-hidden rounded-full bg-[color:color-mix(in_srgb,var(--eo-fg)_18%,transparent)] transition-colors group-hover:bg-[color:color-mix(in_srgb,var(--eo-fg)_35%,transparent)] md:w-7">
                      {k < p.i && <span className="absolute inset-0 bg-[color:var(--eo-fg)] opacity-60" />}
                      {k === p.i && (
                        <motion.span
                          key={`${p.i}-${p.playing}-${p.spent}`}
                          className="absolute inset-y-0 left-0 bg-[color:var(--eo-fg)]"
                          initial={{ width: `${(p.spent / beats[k].ms) * 100}%` }}
                          animate={{ width: p.playing ? '100%' : `${(p.spent / beats[k].ms) * 100}%` }}
                          transition={{ duration: p.playing ? Math.max(0, beats[k].ms - p.spent) / 1000 : 0, ease: 'linear' }}
                        />
                      )}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

type Centre = { x: number; y: number; r: number }

function useCentres(box: RefObject<HTMLDivElement | null>, tiles: Record<string, RefObject<HTMLDivElement | null>>) {
  const [at, setAt] = useState<Record<string, Centre> | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const measure = () => {
      const b = box.current?.getBoundingClientRect()
      if (!b) return
      const out: Record<string, Centre> = {}
      for (const n of Object.keys(tiles)) {
        const t = tiles[n].current?.getBoundingClientRect()
        if (!t) return
        out[n] = { x: t.left - b.left + t.width / 2, y: t.top - b.top + t.height / 2, r: t.width / 2 }
      }
      setAt(out)
      setSize({ w: b.width, h: b.height })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [box, tiles])
  return { at, size }
}

function curve(a: Centre, b: Centre, bow: number) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / len, dy / len]
  const [nx, ny] = [uy, -ux]
  const gap = a.r + 8
  const s = { x: a.x + ux * gap + nx * bow * 0.35, y: a.y + uy * gap + ny * bow * 0.35 }
  const e = { x: b.x - ux * gap + nx * bow * 0.35, y: b.y - uy * gap + ny * bow * 0.35 }
  const c = { x: (s.x + e.x) / 2 + nx * bow, y: (s.y + e.y) / 2 + ny * bow }
  return { d: `M ${s.x},${s.y} Q ${c.x},${c.y} ${e.x},${e.y}`, s, e }
}

function Beam({ d, s, e, color, run, seconds }: { d: string; s: { x: number; y: number }; e: { x: number; y: number }; color: string; run: string; seconds: number }) {
  const id = `beam-${run}`
  const p = useMotionValue(0)
  useEffect(() => {
    p.set(0)
    const c = animate(p, 1, { duration: seconds, ease: [0.45, 0, 0.25, 1] })
    return () => c.stop()
  }, [p, run, seconds])
  const at = (k: number) => (q: number) => ({ x: s.x + (e.x - s.x) * (q * 1.5 - k), y: s.y + (e.y - s.y) * (q * 1.5 - k) })
  const x1 = useTransform(p, (q) => at(0.5)(q).x)
  const y1 = useTransform(p, (q) => at(0.5)(q).y)
  const x2 = useTransform(p, (q) => at(0)(q).x)
  const y2 = useTransform(p, (q) => at(0)(q).y)
  return (
    <>
      <defs>
        <motion.linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
          <stop stopColor={color} stopOpacity="0" />
          <stop offset="0.6" stopColor={color} />
          <stop offset="0.92" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </motion.linearGradient>
      </defs>
      <path d={d} stroke={`url(#${id})`} strokeWidth={3} strokeLinecap="round" fill="none" style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
    </>
  )
}

export function Lap({ color, seconds }: { color: string; seconds: number }) {
  const ring: CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    border: '1.5px solid transparent',
    WebkitMask: 'linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    mask: 'linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0)',
    pointerEvents: 'none',
  }
  const size = 60
  return (
    <div aria-hidden style={ring}>
      <motion.div
        style={{ position: 'absolute', width: size, aspectRatio: '1', background: `linear-gradient(to left, #fff, ${color}, transparent)`, offsetPath: `rect(0 auto auto 0 round ${size}px)` } as CSSProperties}
        initial={{ offsetDistance: '0%' }}
        animate={{ offsetDistance: '100%' }}
        transition={{ duration: seconds, ease: 'linear', repeat: 1 }}
      />
    </div>
  )
}

export function FlowPlayer({ config, name }: { config: FlowConfig; name: string }) {
  const { nodes, links, beats, groups, ariaLabel } = config
  const box = useRef<HTMLDivElement>(null)
  const refs = useRef<Record<string, RefObject<HTMLDivElement | null>>>({})
  const tiles = useMemo(() => {
    for (const n of nodes) refs.current[n.id] ??= { current: null }
    return refs.current
  }, [nodes])
  const seen = useInView(box, { amount: 0.3 })
  const reduce = !!useReducedMotion()
  const player = usePlayer(beats, seen && !reduce)
  const i = player.i
  const beat = beats[i]
  const { at, size } = useCentres(box, tiles)
  const narrow = size.w > 0 && size.w < 560
  const bow = narrow ? 34 : 44
  const lit = (n: string) => !reduce && (beat.leg?.to === n || beat.tag?.on === n)
  const tags = beats.flatMap((b) => (b.tag ? [b.tag] : []))

  const tile = (node: FlowNode) => {
    const { id, name: title, role, color, icon } = node
    const on = lit(id)
    const tag = reduce ? tags.find((t) => t.on === id) : beat.tag?.on === id ? beat.tag : undefined
    const S = narrow ? 64 : 84
    return (
      <div key={id} className={`relative z-[1] flex ${narrow ? 'flex-row items-center gap-5' : 'flex-col items-center gap-4 text-center'}`}>
        <div className="relative shrink-0" style={{ width: S, height: S }}>
          <div aria-hidden className="absolute inset-[-10%] rounded-full transition-opacity duration-700" style={{ background: color, filter: 'blur(26px)', opacity: on ? 0.55 : 0.16 }} />
          <div ref={tiles[id]} className="relative grid h-full w-full place-items-center rounded-[22px]" style={{ background: 'linear-gradient(160deg, color-mix(in srgb, var(--eo-fg) 9%, var(--eo-bg)), var(--eo-bg))', boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} ${on ? 55 : 22}%, transparent), 0 10px 30px -12px rgba(0,0,0,0.8)`, transition: 'box-shadow 600ms' }}>
            {icon(S)}
            {!reduce && player.playing && beat.tag?.on === id && <Lap key={i} color={beat.tag.color} seconds={1.3} />}
          </div>
        </div>
        <div className={`grid gap-1 ${narrow ? '' : 'justify-items-center'}`}>
          <span className="font-serif text-[19px] leading-tight tracking-tight text-[color:var(--eo-fg)] md:text-[22px]">{title}</span>
          <span className="whitespace-nowrap text-[13px] leading-snug text-[color:var(--eo-fg3)]">{role}</span>
          <div className="h-7">
            <AnimatePresence>
              {tag && (
                <motion.span
                  key={tag.text}
                  initial={reduce ? false : { opacity: 0, y: 6, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.6, ease: OUT, delay: reduce ? 0 : 1.1 }}
                  className="mt-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] leading-none text-[color:var(--eo-fg)]"
                  style={{ background: `color-mix(in srgb, ${tag.color} 14%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tag.color} 45%, transparent)` }}
                >
                  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke={tag.color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 6.2l2.2 2.2 4.8-5" />
                  </svg>
                  {tag.text}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[20px] px-5 pb-5 pt-6 md:px-8 md:pb-6 md:pt-7" style={{ boxShadow: 'inset 0 0 0 1px var(--eo-line)' }}>
      {!reduce && (
        <div aria-live="polite" className="mb-2 min-h-[4.2rem] md:min-h-[3rem]">
          <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: OUT }} className={`max-w-[62ch] ${T.title}`}>
            {beat.say}
          </motion.p>
        </div>
      )}
      <div ref={box} role="img" aria-label={ariaLabel} className={`relative grid ${narrow ? 'gap-20 py-2 pl-12' : 'grid-cols-3 items-start py-10'}`}>
        {at && size.w > 0 && (
          <svg aria-hidden width={size.w} height={size.h} className="pointer-events-none absolute inset-0 overflow-visible">
            {links.map(({ a, b, color, label }) => {
              if (!at[a] || !at[b]) return null
              const outward = curve(at[a], at[b], bow)
              const back = curve(at[a], at[b], -bow)
              const mid = { x: (at[a].x + at[b].x) / 2, y: (at[a].y + at[b].y) / 2 }
              return (
                <g key={a + b}>
                  <path d={outward.d} stroke={color} strokeOpacity={0.22} strokeWidth={1.5} fill="none" strokeLinecap="round" />
                  <path d={back.d} stroke={color} strokeOpacity={0.22} strokeWidth={1.5} fill="none" strokeLinecap="round" />
                  <text x={narrow ? mid.x + bow + 14 : mid.x} y={narrow ? mid.y : mid.y - bow - 12} textAnchor={narrow ? 'start' : 'middle'} dominantBaseline={narrow ? 'central' : 'auto'} fontSize={13} fill={color}>
                    {label}
                  </text>
                </g>
              )
            })}
            {!reduce &&
              player.playing &&
              beat.leg &&
              at[beat.leg.from] &&
              at[beat.leg.to] &&
              (() => {
                const { from, to, back, color } = beat.leg
                const link = links.find((l) => (l.a === from && l.b === to) || (l.a === to && l.b === from))
                const [a, b] = link && link.a === to ? [to, from] : [from, to]
                const c = curve(at[a], at[b], back ? -bow : bow)
                const forward = a === from
                return <Beam key={i} run={`${name}-${i}`} d={c.d} s={forward ? c.s : c.e} e={forward ? c.e : c.s} color={color} seconds={2.2} />
              })()}
          </svg>
        )}
        {nodes.map(tile)}
      </div>
      {!reduce && (
        <div className="mt-2">
          <Controls p={player} beats={beats} groups={groups} />
        </div>
      )}
    </div>
  )
}
