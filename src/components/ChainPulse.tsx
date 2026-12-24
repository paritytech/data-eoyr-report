import { useEffect, useRef } from 'react'
import type { ChainId } from '../content'
import { AROUND, C, DOT_PITCH, NODE, OUTER, PLACE, SIZE, ends, outerRing, validatorRing, type Line } from './chainGeometry'
import { VALIDATOR_STEPS } from './Changes'
import { COMPARED, HUB_COUNTERPARTS, VALIDATED_DAILY_AVERAGE, XCM_ROUTES } from '../data/network2026'
import { HUB_BLOCK_TIME } from '../data/hub2026'

export const ASSEMBLY = {
  ring: { lasts: 600, row: 40, from: 0.15 },
  node: { at: 350, each: 60, lasts: 500, from: 16 },
  line: { at: 800, each: 50, lasts: 450 },
  count: { at: 900 },
  outer: { at: 1500, lasts: 600 },
  alive: 2200,
} as const

const RELAY_BLOCK = COMPARED.block_time[1]
const HUB_BLOCK = HUB_BLOCK_TIME.since

const counted = (rows: readonly { label: string; value: number }[], label: string) => rows.find((r) => r.label === label)?.value ?? 0

const ROUTES: readonly { line: Line; messages: number; bothWays: boolean }[] = [
  { line: ['relay', 'coretime'] as const, messages: counted(XCM_ROUTES, 'Coretime → Relay chain'), bothWays: false },
  { line: ['relay', 'hub'] as const, messages: counted(HUB_COUNTERPARTS, 'Relay chain'), bothWays: true },
  { line: ['hub', 'bridge'] as const, messages: counted(HUB_COUNTERPARTS, 'Bridge Hub'), bothWays: true },
].filter((r) => r.messages > 0)

const BUSIEST_EVERY = 3
const BUSIEST = Math.max(1, ...ROUTES.map((r) => r.messages))
const everySeconds = (messages: number) => (BUSIEST_EVERY * BUSIEST) / messages

const OTHER_CHAINS = outerRing(30)
const VALIDATION = { every: 1.5, lasts: 1.9, perSecond: VALIDATED_DAILY_AVERAGE / 86_400 }

export const VALIDATORS = VALIDATOR_STEPS[VALIDATOR_STEPS.length - 1].set
const RING = validatorRing(VALIDATORS)

export interface Stress {
  ring: number
  nodes: number
  lift: number
}
export const EVEN: Stress = { ring: 1, nodes: 1, lift: 1 }

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (p: number) => p * p * (3 - 2 * p)
const easeOut = (p: number) => 1 - (1 - p) ** 4
const LEVELS = 8
const MAX = VALIDATORS
const xs = new Float32Array(MAX)
const ys = new Float32Array(MAX)
const level = new Uint8Array(MAX)

type Colours = Record<ChainId, string> & { fg2: string; fg3: string }

const FALLBACK: Colours = {
  relay: '#8ec899',
  hub: '#a8bffc',
  coretime: '#bdaf6b',
  bridge: '#64bdd2',
  collectives: '#edb387',
  people: '#c2b7f7',
  bulletin: '#66c1b2',
  fg2: '#d6d3d1',
  fg3: '#a8a29e',
}

interface Frame {
  t: number
  since: number
  current: ChainId | null
  together: boolean
  still: boolean
  stress: Stress
  px: number
  colours: Colours
}

function liftAt(age: number) {
  if (age < 0.18) return easeOut(age / 0.18)
  if (age < 0.88) return 1 - ease((age - 0.18) / 0.7)
  return 0
}

function drawRing(ctx: CanvasRenderingContext2D, f: Frame) {
  const now = RING
  const base = Math.max(0.5, (f.current === 'relay' ? 0.95 : f.current === null && !f.together ? 0.78 : 0.62) * f.stress.ring)
  const alive = !f.still && f.since > ASSEMBLY.alive
  const lift = alive ? liftAt(f.t % RELAY_BLOCK) * f.stress.lift : 0

  for (let i = 0; i < now.length; i++) {
    let { r } = now[i]
    const { a } = now[i]
    let alpha = base
    const bloom = easeOut(clamp((f.since - now[i].row * ASSEMBLY.ring.row) / ASSEMBLY.ring.lasts))
    r *= ASSEMBLY.ring.from + (1 - ASSEMBLY.ring.from) * bloom
    alpha *= bloom
    r += 2.5 * lift
    alpha += (1 - alpha) * lift
    xs[i] = C + r * Math.cos(a)
    ys[i] = C + r * Math.sin(a)
    level[i] = Math.round(clamp(alpha) * LEVELS)
  }
  const radius = Math.min(1.6 * f.px, DOT_PITCH * 0.34)
  ctx.fillStyle = f.colours.relay
  for (let l = 1; l <= LEVELS; l++) {
    ctx.globalAlpha = l / LEVELS
    ctx.beginPath()
    for (let i = 0; i < now.length; i++) {
      if (level[i] !== l) continue
      ctx.moveTo(xs[i] + radius, ys[i])
      ctx.arc(xs[i], ys[i], radius, 0, 2 * Math.PI)
    }
    ctx.fill()
  }
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.01) return
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fill()
}

function drawOthers(ctx: CanvasRenderingContext2D, f: Frame) {
  const shown = clamp((f.since - ASSEMBLY.outer.at) / ASSEMBLY.outer.lasts)
  if (shown <= 0) return
  const coretime = f.current === 'coretime'
  ctx.fillStyle = f.colours.fg3
  ctx.globalAlpha = (coretime ? 0.6 : 0.35) * shown
  ctx.beginPath()
  for (const a of OTHER_CHAINS) {
    const [x, y] = [C + OUTER * Math.cos(a), C + OUTER * Math.sin(a)]
    ctx.moveTo(x + 1.4 * f.px, y)
    ctx.arc(x, y, 1.4 * f.px, 0, 2 * Math.PI)
  }
  ctx.fill()
  if (f.still || f.since < ASSEMBLY.alive) return
  ctx.fillStyle = coretime ? f.colours.coretime : f.colours.fg2
  const n = Math.floor(f.t / VALIDATION.every)
  const end = RING[0].r + 6
  for (const m of [n, n - 1]) {
    const age = f.t - m * VALIDATION.every
    if (age >= VALIDATION.lasts) continue
    const a = OTHER_CHAINS[((m * 2654435761) >>> 0) % OTHER_CHAINS.length]
    const envelope = 0.85 * Math.sin(Math.PI * (age / VALIDATION.lasts))
    ;[0, 0.04, 0.08].forEach((behind, k) => {
      const p = ease(clamp(age / VALIDATION.lasts - behind))
      const r = OUTER + (end - OUTER) * p
      dot(ctx, C + r * Math.cos(a), C + r * Math.sin(a), (2.2 - k * 0.5) * f.px, envelope / (1 + k * 1.3))
    })
  }
}

const PARTICLE = { lasts: 1.7, tail: [0, 0.035, 0.07] }

function drawMessages(ctx: CanvasRenderingContext2D, f: Frame) {
  if (f.still || f.since < ASSEMBLY.alive) return
  for (const route of ROUTES) {
    const every = everySeconds(route.messages)
    const n = Math.floor(f.t / every)
    const age = f.t - n * every
    if (age >= PARTICLE.lasts) continue
    const { x1, y1, x2, y2 } = ends(route.line)
    const outwards = route.bothWays && n % 2 === 0
    ctx.fillStyle = f.colours[outwards ? route.line[0] : route.line[1]]
    const peak = f.current === null || route.line.includes(f.current) ? 0.9 * f.stress.nodes : 0.55
    const strength = Math.max(0.55, peak) * Math.sin(Math.PI * (age / PARTICLE.lasts)) ** 0.5
    PARTICLE.tail.forEach((behind, k) => {
      const p = ease(clamp(age / PARTICLE.lasts - behind))
      const q = outwards ? p : 1 - p
      dot(ctx, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q, (2.6 - k * 0.6) * f.px, strength / (1 + k * 1.2))
    })
  }
}

const SPOKE = { lasts: 1.1, dash: 22 }
const HALO = { from: 2, to: 10 }

function halo(ctx: CanvasRenderingContext2D, f: Frame, id: ChainId, e: number, peak: number, to: number = HALO.to) {
  const { x, y } = PLACE[id]
  ctx.strokeStyle = f.colours[id]
  ctx.globalAlpha = peak * (1 - e)
  ctx.beginPath()
  ctx.arc(x, y, NODE + (HALO.from + (to - HALO.from) * easeOut(e)) * f.px, 0, 2 * Math.PI)
  ctx.stroke()
}

function drawBlocks(ctx: CanvasRenderingContext2D, f: Frame) {
  if (f.still || f.since < ASSEMBLY.alive) return
  const age = f.t % RELAY_BLOCK
  if (age < SPOKE.lasts) {
    const p = easeOut(age / SPOKE.lasts)
    const alpha = 0.85 * Math.min(1, age / 0.08, (SPOKE.lasts - age) / 0.12)
    ctx.lineWidth = 2 * f.px
    ctx.lineCap = 'round'
    for (const chain of AROUND) {
      const { x1, y1, x2, y2 } = ends(['relay', chain.id])
      const length = Math.hypot(x2 - x1, y2 - y1)
      const [head, tail] = [p * length, Math.max(0, p * length - SPOKE.dash)]
      const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length]
      ctx.strokeStyle = f.colours[chain.id]
      ctx.globalAlpha = alpha * (f.current === null || f.current === chain.id || f.current === 'relay' ? 1 : 0.65)
      ctx.beginPath()
      ctx.moveTo(x1 + ux * tail, y1 + uy * tail)
      ctx.lineTo(x1 + ux * head, y1 + uy * head)
      ctx.stroke()
    }
  }
  ctx.lineWidth = f.px
  const echo = age - SPOKE.lasts
  if (echo >= 0 && echo < 0.6) for (const chain of AROUND) if (chain.id !== 'hub') halo(ctx, f, chain.id, echo / 0.6, 0.5)
  const hub = f.t % HUB_BLOCK
  if (hub < 0.7) halo(ctx, f, 'hub', hub / 0.7, 0.4, 7)
}

function draw(ctx: CanvasRenderingContext2D, pixels: number, f: Frame) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, pixels, pixels)
  if (f.since < 0) return
  ctx.setTransform(pixels / SIZE, 0, 0, pixels / SIZE, 0, 0)
  drawOthers(ctx, f)
  drawRing(ctx, f)
  drawBlocks(ctx, f)
  drawMessages(ctx, f)
  ctx.globalAlpha = 1
}

const TOKENS: (keyof Colours)[] = ['relay', 'hub', 'coretime', 'bridge', 'collectives', 'people', 'bulletin', 'fg2', 'fg3']

function readColours(el: Element): Colours {
  const style = getComputedStyle(el)
  const out = { ...FALLBACK }
  for (const k of TOKENS) {
    const v = style.getPropertyValue(k === 'fg2' || k === 'fg3' ? `--eo-${k}` : `--eo-chain-${k}`).trim()
    if (v) out[k] = v
  }
  return out
}

export function ChainPulse({
  current,
  together,
  startedAt,
  still,
  stress = EVEN,
  oversample = 1,
}: {
  current: ChainId | null
  together?: readonly ChainId[]
  startedAt: number | null
  still: boolean
  stress?: Stress
  oversample?: number
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const state = useRef({ current, together: Boolean(together), startedAt, still, stress })
  const refresh = useRef<(() => void) | null>(null)

  useEffect(() => {
    state.current = { current, together: Boolean(together), startedAt, still, stress }
    refresh.current?.()
  }, [current, together, startedAt, still, stress])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let frame = 0
    let onScreen = false
    let width = 0
    let colours = FALLBACK
    let frames = 0

    const paint = () => {
      if (!width) return
      const s = state.current
      const now = performance.now()
      const since = s.still ? Infinity : s.startedAt === null ? -1 : now - s.startedAt
      draw(ctx, el.width, { t: now / 1000, since, current: s.current, together: s.together, still: s.still, stress: s.stress, px: SIZE / width, colours })
    }
    const tick = () => {
      frame = requestAnimationFrame(tick)
      if (++frames % 60 === 0) colours = readColours(el)
      paint()
    }
    const sync = () => {
      const run = onScreen && !document.hidden && !state.current.still && state.current.startedAt !== null
      if (run && !frame) frame = requestAnimationFrame(tick)
      if (!run && frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      if (!run) {
        colours = readColours(el)
        paint()
      }
    }
    const fit = () => {
      width = el.offsetWidth
      const size = Math.round(width * Math.min(window.devicePixelRatio || 1, 2) * oversample)
      if (el.width !== size) el.width = el.height = size
      colours = readColours(el)
      paint()
    }

    const resize = new ResizeObserver(fit)
    resize.observe(el)
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      sync()
    })
    seen.observe(el)
    document.addEventListener('visibilitychange', sync)
    refresh.current = sync
    fit()
    return () => {
      refresh.current = null
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', sync)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [oversample])

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
}
