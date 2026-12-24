import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { CHAINS, type Chain, type ChainId } from '../content'
import { AROUND, C, LINES, NODE, OUTER, ORBIT, PLACE, RING, SIZE, chainColour, ends } from './chainGeometry'
import { ASSEMBLY, ChainPulse, EVEN, VALIDATORS, type Stress } from './ChainPulse'

const FG = 'var(--eo-fg)'
const FG2 = 'var(--eo-fg2)'
const FG3 = 'var(--eo-fg3)'
const BG = 'var(--eo-bg)'
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

export const HEADER_PX = 58
export const STRIP_PX = 56
export const below = (px: number) => `calc(env(safe-area-inset-top, 0px) + ${px}px)`

type Mark = 'whole' | 'current' | 'read' | 'ahead'

function markOf(chain: Chain, current: ChainId | null, together?: readonly ChainId[]): Mark {
  if (together) return together.includes(chain.id) ? 'current' : 'read'
  if (current === null) return 'whole'
  const [at, i] = [CHAINS.findIndex((c) => c.id === current), CHAINS.indexOf(chain)]
  return i === at ? 'current' : i < at ? 'read' : 'ahead'
}

const said = (chain: Chain, mark: Mark) => (mark === 'read' ? `${chain.name}, read` : chain.name)

const LABEL_PX = 13

const DOT = 2.9
const G = NODE / 26

const around = (count: number, radius: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + turn + (i / count) * 2 * Math.PI
    return [G * radius * Math.cos(a), G * radius * Math.sin(a)] as const
  })

const RING6 = around(6, 15.5)

const LETTER: Partial<Record<ChainId, string>> = { hub: 'H', coretime: 'C', bridge: 'B', people: 'P' }

function Glyph({ id }: { id: ChainId }) {
  if (id === 'relay') {
    return (
      <g fill="currentColor">
        {around(6, 13, Math.PI / 6).map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={DOT * 1.7} ry={DOT * 1.05} transform={`rotate(${(i * 60 + 120) % 360} ${x} ${y})`} />
        ))}
      </g>
    )
  }
  if (id === 'collectives') {
    const person = (x: number, s: number) => (
      <g key={x} transform={`translate(${x * G} ${0}) scale(${s})`}>
        <circle cx={0} cy={-7.5 * G} r={4 * G} />
        <path d={`M ${-6.5 * G} ${10 * G} V ${4 * G} a ${6.5 * G} ${6.5 * G} 0 0 1 ${13 * G} 0 V ${10 * G} Z`} />
      </g>
    )
    return <g fill="currentColor">{[person(-11, 0.8), person(11, 0.8), person(0, 1)]}</g>
  }
  const ring = RING6.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={DOT} />)
  const letter = LETTER[id]
  return (
    <g fill="currentColor">
      {ring}
      {letter ? (
        <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize={17 * G} fontWeight={700} className="font-sans">
          {letter}
        </text>
      ) : (
        [-3.6, 3.6].flatMap((y) => [-3.6, 3.6].map((x) => <circle key={`${x}${y}`} cx={x * G} cy={y * G} r={DOT * 0.9} />))
      )}
    </g>
  )
}

export function ChainMark({ id, size = 44, filled = true }: { id: ChainId; size?: number; filled?: boolean }) {
  const colour = chainColour(id)
  return (
    <svg aria-hidden width={size} height={size} viewBox={`${-NODE} ${-NODE} ${NODE * 2} ${NODE * 2}`} fill="none" className="block">
      <circle r={NODE} fill={colour} fillOpacity={filled ? 1 : 0.22} />
      <g style={{ color: filled ? BG : colour }} opacity={filled ? 1 : 0.9} transform={size < 32 ? 'scale(1.3)' : undefined}>
        <Glyph id={id} />
      </g>
    </svg>
  )
}

const LEAN = { towards: 0.08, lasts: 900 }

type Phase = 'before' | 'assembling' | 'done'

function usePhase(start: boolean): { phase: Phase; startedAt: number | null } {
  const reduce = useReducedMotion()
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!start || reduce) {
      setStartedAt(null)
      setSettled(false)
      return
    }
    const frame = requestAnimationFrame(() => setStartedAt(performance.now()))
    const timer = window.setTimeout(() => setSettled(true), ASSEMBLY.alive)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [start, reduce])
  if (reduce) return { phase: 'done', startedAt: null }
  return { phase: settled ? 'done' : startedAt !== null ? 'assembling' : 'before', startedAt }
}

function useUnit(ref: React.RefObject<HTMLElement | null>) {
  const [unit, setUnit] = useState(SIZE / 420)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => {
      if (el.offsetWidth > 0) setUnit(SIZE / el.offsetWidth)
    }
    const ro = new ResizeObserver(read)
    ro.observe(el)
    read()
    return () => ro.disconnect()
  }, [ref])
  return unit
}

export type Focus = 'all' | 'relay' | 'around' | 'lift'

const STRESS: Record<Focus, Stress> = {
  all: EVEN,
  relay: { ring: 1.45, nodes: 0.5, lift: 1 },
  around: { ring: 0.75, nodes: 1, lift: 1 },
  lift: { ring: 1, nodes: 1, lift: 1.4 },
}

export function ChainMap({
  current,
  together,
  start,
  follow,
  focus = 'all',
  onGo,
  oversample,
  zoom = 1,
}: {
  current: ChainId | null
  together?: readonly ChainId[]
  start: boolean
  follow: boolean
  focus?: Focus
  onGo?: (id: ChainId, from: DOMRect) => void
  oversample?: number
  zoom?: number
}) {
  const box = useRef<HTMLDivElement | null>(null)
  const { phase, startedAt } = usePhase(start)
  const reduce = useReducedMotion()
  const px = useUnit(box)
  const tx = px / zoom
  const shown = phase !== 'before'
  const assembling = phase === 'assembling'
  const move = (value: string) => (reduce ? 'none' : value)
  const whole = current === null && !together
  const stress = whole ? STRESS[focus] : EVEN
  const quiet = whole && focus === 'relay'

  const at = current ? PLACE[current] : PLACE.relay
  const closer = follow && !reduce && current !== null && current !== 'relay'
  const lean: CSSProperties = {
    transform: closer ? `translate(${((C - at.x) * LEAN.towards) / px}px, ${((C - at.y) * LEAN.towards) / px}px)` : 'translate(0px, 0px)',
    transition: move(`transform ${LEAN.lasts}ms ${EASE}`),
  }

  const go = (id: ChainId) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onGo || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const mark = e.currentTarget.querySelector('[data-mark]')
    if (!mark) return
    e.preventDefault()
    onGo(id, mark.getBoundingClientRect())
  }

  const bridge = PLACE.bridge
  const away = (r: number) => ({ x: C + r * bridge.ux, y: C + r * bridge.uy })
  const [off1, off2] = [away(ORBIT + NODE), away(OUTER + 46)]
  const hubToBridge = ends(['hub', 'bridge'])

  return (
    <nav aria-label="The Polkadot network" className="w-full">
      <div ref={box} className="relative aspect-square w-full" style={lean}>
        <ChainPulse current={current} together={together} startedAt={startedAt} still={Boolean(reduce)} stress={stress} oversample={oversample} />
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 block h-full w-full overflow-visible font-sans"
          style={{ fontSize: LABEL_PX * tx, transition: move(`font-size 700ms cubic-bezier(0.32, 0.72, 0, 1)`) }}
          fill="none"
        >
          <defs>
            <linearGradient id="eo-chain-away" gradientUnits="userSpaceOnUse" x1={off1.x} y1={off1.y} x2={off2.x} y2={off2.y}>
              <stop offset="0" stopColor={chainColour('bridge')} stopOpacity={0.7} />
              <stop offset="1" stopColor={chainColour('bridge')} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="eo-chain-hub-bridge" gradientUnits="userSpaceOnUse" x1={hubToBridge.x1} y1={hubToBridge.y1} x2={hubToBridge.x2} y2={hubToBridge.y2}>
              <stop offset="0" stopColor={chainColour('hub')} />
              <stop offset="1" stopColor={chainColour('bridge')} />
            </linearGradient>
          </defs>

          <line
            aria-hidden
            x1={off1.x}
            y1={off1.y}
            x2={off2.x}
            y2={off2.y}
            stroke="url(#eo-chain-away)"
            strokeWidth={1.25 * px}
            style={{
              opacity: shown ? (whole ? (quiet ? 0.5 : 1) : current === 'bridge' ? 1 : 0.4) : 0,
              transition: move(`opacity 600ms ease ${assembling ? ASSEMBLY.line.at + 400 : 0}ms`),
            }}
          />

          {LINES.map((line, k) => {
            const on = together ? line[0] === 'relay' && together.includes(line[1]) : current === null || line.includes(current)
            const delay = assembling ? ASSEMBLY.line.at + k * ASSEMBLY.line.each : 0
            const lasts = assembling ? ASSEMBLY.line.lasts : 600
            const strength = whole ? (quiet ? 0.35 : 0.6) : 0.9
            return (
              <g key={line.join()} aria-hidden>
                <line
                  {...ends(line)}
                  stroke="var(--eo-line-strong)"
                  strokeWidth={px}
                  strokeDasharray={`${2 * px} ${4 * px}`}
                  style={{ opacity: shown ? 1 : 0, transition: move(`opacity ${lasts}ms ease ${delay}ms`) }}
                />
                <line
                  {...ends(line)}
                  pathLength={1}
                  stroke={line[0] === 'relay' ? chainColour(line[1]) : 'url(#eo-chain-hub-bridge)'}
                  strokeWidth={1.25 * px}
                  strokeDasharray={1}
                  style={{
                    strokeDashoffset: shown && on ? 0 : 1,
                    opacity: strength,
                    transition: move(`stroke-dashoffset ${lasts}ms ${EASE} ${delay}ms, opacity 400ms ease`),
                  }}
                />
              </g>
            )
          })}

          {CHAINS.map((chain) => {
            const mark = markOf(chain, current, together)
            const place = PLACE[chain.id]
            const k = AROUND.indexOf(chain)
            const relay = chain.id === 'relay'
            const delay = assembling && k >= 0 ? ASSEMBLY.node.at + k * ASSEMBLY.node.each : 0
            const settle: CSSProperties = {
              opacity: shown ? (relay || !quiet ? 1 : 0.5) : 0,
              transform: shown || relay ? 'translate(0px, 0px) scale(1)' : `translate(${place.ux * ASSEMBLY.node.from}px, ${place.uy * ASSEMBLY.node.from}px) scale(0.8)`,
              transition: move(`opacity ${assembling ? ASSEMBLY.node.lasts : 400}ms ease ${delay}ms, transform ${ASSEMBLY.node.lasts}ms ${EASE} ${delay}ms`),
            }
            return (
              <g key={chain.id} transform={`translate(${place.x} ${place.y})`}>
                <a
                  href={`#${chain.id}`}
                  onClick={go(chain.id)}
                  aria-label={said(chain, mark)}
                  aria-current={mark === 'current' ? 'true' : undefined}
                  className="group cursor-pointer text-[color:var(--eo-fg)] outline-none focus-visible:outline-none"
                >
                  <circle r={relay ? RING + 6 : Math.max(NODE + 16, 22 * px)} fill="transparent" />
                  <circle r={(relay ? RING : NODE) + 6 * px} stroke={FG} strokeWidth={2 * px} className="opacity-0 group-focus-visible:opacity-100" />
                  <g style={settle}>
                    {relay ? (
                      <Ring mark={mark} shown={shown} count={VALIDATORS} dim={whole && focus === 'around'} px={tx} move={move} />
                    ) : (
                      <Node id={chain.id} mark={mark} above={place.uy < -0.1} name={chain.name} px={px} tx={tx} move={move} />
                    )}
                  </g>
                </a>
              </g>
            )
          })}
        </svg>
      </div>
    </nav>
  )
}

const STATE = 'opacity 400ms ease, fill-opacity 400ms ease, stroke-opacity 400ms ease, stroke 400ms ease, fill 400ms ease, color 400ms ease'

interface Drawn {
  mark: Mark
  px: number
  move: (value: string) => string
}

function Ring({ mark, shown, count, dim, px, move }: Drawn & { shown: boolean; count: number; dim: boolean }) {
  const on = mark === 'current'
  const labels = (at: number): CSSProperties => ({
    opacity: shown ? (dim ? 0.6 : 1) : 0,
    transition: move(`opacity ${ASSEMBLY.outer.lasts}ms ease ${shown ? at : 0}ms`),
  })
  return (
    <>
      <circle data-mark r={NODE} />
      <circle
        r={RING + 2 * px}
        stroke={FG}
        strokeWidth={1.25 * px}
        className="opacity-0 transition-opacity duration-300 group-hover:opacity-60 data-[on=true]:opacity-100 motion-reduce:transition-none"
        data-on={on}
      />
      <g textAnchor="middle" style={labels(ASSEMBLY.outer.at)}>
        <text y={-21 * px} dominantBaseline="central" fill={on || mark === 'whole' ? FG : FG2} fontWeight={on ? 500 : 400} style={{ fontSize: 12 * px, transition: move('font-size 700ms cubic-bezier(0.32, 0.72, 0, 1)') }}>
          Relay
        </text>
        <text y={17 * px} dominantBaseline="central" fill={FG3} style={{ fontSize: 10 * px, transition: move('font-size 700ms cubic-bezier(0.32, 0.72, 0, 1)') }}>
          active validators
        </text>
      </g>
      <text
        y={-1 * px}
        textAnchor="middle"
        dominantBaseline="central"
        fill={FG}
        className="font-serif tabular-nums"
        style={{ fontSize: 24 * px, fontVariantNumeric: 'tabular-nums', ...labels(ASSEMBLY.count.at), transition: `${labels(ASSEMBLY.count.at).transition}, ${move('font-size 700ms cubic-bezier(0.32, 0.72, 0, 1)')}` }}
      >
        {count}
      </text>
    </>
  )
}

function Node({ id, mark, above, name, px, tx, move }: Drawn & { id: ChainId; above: boolean; name: string; tx: number }) {
  const on = mark === 'current'
  const ahead = mark === 'ahead'
  const colour = chainColour(id)
  return (
    <>
      <circle r={NODE} fill={BG} />
      <circle r={NODE} stroke={FG3} strokeWidth={1.25 * px} strokeDasharray={`${3 * px} ${4 * px}`} style={{ opacity: ahead ? 1 : 0, transition: move(STATE) }} />
      <circle
        data-mark
        r={NODE}
        stroke={mark === 'read' ? FG2 : FG3}
        strokeWidth={px}
        fill={colour}
        className="group-hover:stroke-[color:var(--eo-fg)]"
        style={{ strokeOpacity: ahead ? 0 : 1, fillOpacity: on ? 1 : 0, transition: move(STATE) }}
      />
      <g style={{ color: on ? BG : colour, opacity: on || mark === 'whole' ? 1 : mark === 'read' ? 0.8 : 0.6, transition: move(STATE) }}>
        <Glyph id={id} />
      </g>
      <text
        y={above ? -(NODE + 9 * tx) : NODE + 9 * tx}
        textAnchor="middle"
        dominantBaseline={above ? 'auto' : 'hanging'}
        fill={on ? FG : ahead ? FG3 : FG2}
        fontWeight={on ? 500 : 400}
        style={{ transition: move(STATE) }}
      >
        {name}
      </text>
    </>
  )
}

export function ChainStrip({ current, together, shown, onGo }: { current: ChainId | null; together?: readonly ChainId[]; shown: boolean; onGo: (id: ChainId) => void }) {
  return (
    <nav
      aria-label="The Polkadot network, chain by chain"
      className="sticky z-40 bg-[color:color-mix(in_srgb,var(--eo-bg)_82%,transparent)] shadow-[0_1px_0_var(--eo-line)] backdrop-blur-xl transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none lg:hidden"
      style={{
        top: `calc(env(safe-area-inset-top, 0px) + ${HEADER_PX}px)`,
        height: STRIP_PX,
        opacity: shown ? 1 : 0,
        transform: shown ? 'translateY(0)' : 'translateY(-8px)',
        visibility: shown ? 'visible' : 'hidden',
      }}
    >
      <ol role="list" className="mx-auto grid h-full max-w-[560px] grid-cols-7 px-1">
        {CHAINS.map((chain, i) => {
          const on = chain.id === current
          const label = i === 0 ? 'left-2' : i === CHAINS.length - 1 ? 'right-2' : 'left-1/2 -translate-x-1/2'
          return (
            <li key={chain.id} className="min-w-0">
              <a
                href={`#${chain.id}`}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  onGo(chain.id)
                }}
                aria-label={chain.name}
                aria-current={on ? 'true' : undefined}
                className="relative flex h-full min-w-[44px] justify-center rounded-md pt-[6px] text-[color:var(--eo-fg)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[color:var(--eo-fg)]"
              >
                <ChainMark id={chain.id} size={28} filled={on || Boolean(together?.includes(chain.id))} />
                <span
                  aria-hidden
                  className={`pointer-events-none absolute bottom-[5px] ${label} whitespace-nowrap text-[11px] font-medium leading-none text-[color:var(--eo-fg)] transition-opacity duration-300 motion-reduce:transition-none`}
                  style={{ opacity: on ? 1 : 0 }}
                >
                  {chain.name}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
