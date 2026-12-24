import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import {
  animate,
  cubicBezier,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion'
import { HERO, type Chapter } from '../content'
import { SEAT } from './chainGeometry'
import { rich } from './primitives'
import { MARK_PATHS, PolkadotMark } from './PolkadotMark'

const SCREENS = 4
const HOLD_MIN = 640
const DRIFT = 4
const at = (screens: number) => screens / SCREENS
const MELD: [number, number] = [at(0.08), at(0.71)]
const ZOOM: [number, number] = [at(0.76), at(2.4)]
const LAND = at(2.45)
const HOLD_SCREENS = SCREENS - 2.45
const ZOOM_MIN = 12
const CLEAR = 1.05
const TURN = 60
const ARRIVE_FROM = 0.2
const ARRIVE_NOT_BEFORE = at(1.55)
const JUMP_SCREENS = 2.5

const SETTLE = {
  from: 0.7,
  each: 0.7,
  gap: 0.28,
  rise: 14,
  blur: 6,
}
const settleEase = cubicBezier(0.22, 0.61, 0.36, 1)

const FLIGHT_GLOW = 'radial-gradient(60% 45% at 50% 55%, color-mix(in srgb, var(--eo-fg) 9%, transparent), transparent 70%)'

const NAV_EDGE = 'calc(3.5rem + 2px + env(safe-area-inset-top, 0px))'

const NAV_MASK: CSSProperties = {
  maskImage: `linear-gradient(to bottom, transparent ${NAV_EDGE}, black calc(${NAV_EDGE} + 20px))`,
  WebkitMaskImage: `linear-gradient(to bottom, transparent ${NAV_EDGE}, black calc(${NAV_EDGE} + 20px))`,
}

const unit = (v: number, [a, b]: [number, number]) => Math.min(1, Math.max(0, (v - a) / (b - a)))

interface Arrival {
  start: number
  zoomTo: number
}

const ARRIVAL_GUESS: Arrival = { start: ARRIVE_NOT_BEFORE, zoomTo: 16 }

const zoomAt = (v: number, a: Arrival) => a.zoomTo ** unit(v, ZOOM)

const pageScaleAt = (v: number, a: Arrival) => {
  const u = unit(v, [a.start, LAND])
  return ARRIVE_FROM ** ((1 - u) * (1 - u))
}

let dotOutline: [number, number][] | null = null
function readDotOutline(svgPaths: NodeListOf<SVGPathElement>) {
  if (dotOutline || !svgPaths.length) return dotOutline
  const pts: [number, number][] = []
  for (const path of svgPaths) {
    const length = path.getTotalLength()
    if (!length) return null
    for (let i = 0; i < 64; i++) {
      const q = path.getPointAtLength((length * i) / 64)
      pts.push([q.x - 128, q.y - 128])
    }
  }
  return (dotOutline = pts)
}

interface Box {
  l: number
  t: number
  r: number
  b: number
}

function planArrival(page: Box, dots: [number, number][], glyphs: Box[], corner: number): Arrival {
  const hole = Math.min(...dots.map(([x, y]) => Math.hypot(x, y)))
  const zoomTo = Math.max(ZOOM_MIN, (corner / hole) * CLEAR)
  const reach = Math.max(...[page.l, page.r].flatMap((x) => [page.t, page.b].map((y) => Math.hypot(x, y))))

  const fits = (v: number, start: number) => {
    const z = zoomAt(v, { start, zoomTo })
    const k = pageScaleAt(v, { start, zoomTo })
    if (k * reach < z * hole) return true
    const l = k * page.l
    const t = k * page.t
    const r = k * page.r
    const b = k * page.b
    for (const g of glyphs) {
      if (z * g.l < r && z * g.r > l && z * g.t < b && z * g.b > t) return false
    }
    const turn = (TURN * unit(v, ZOOM) * Math.PI) / 180
    const cos = Math.cos(turn) * z
    const sin = Math.sin(turn) * z
    for (const [x, y] of dots) {
      const px = x * cos - y * sin
      const py = x * sin + y * cos
      if (px > l && px < r && py > t && py < b) return false
    }
    return true
  }

  const STEP = at(0.02)
  const LATEST = LAND - at(0.5)
  for (let start = ARRIVE_NOT_BEFORE; start < LATEST; start += STEP) {
    let ok = true
    for (let v = start; v <= LAND && ok; v += STEP) ok = fits(v, start)
    if (ok) return { start, zoomTo }
  }
  return { start: LATEST, zoomTo }
}

function useGlide(source: MotionValue<number>, screens = SCREENS) {
  const p = useMotionValue(source.get())
  const heard = useRef(false)
  useMotionValueEvent(source, 'change', (v) => {
    if (!heard.current || Math.abs(v - p.get()) * screens > JUMP_SCREENS) {
      heard.current = true
      p.jump(v)
      return
    }
    animate(p, v, { type: 'spring', stiffness: 70, damping: 24, mass: 0.6, restDelta: 0.0005 })
  })
  return p
}

function useWithArrival<T, A = Arrival>(p: MotionValue<number>, arrival: MotionValue<A>, fn: (v: number, a: A) => T) {
  return useTransform([p, arrival] as MotionValue[], ([v, a]) => fn(v as number, a as A))
}

function useSettleClock(count: number, shown: () => boolean, due: () => boolean, watch: MotionValue[]) {
  const clock = useMotionValue(0)
  const settling = useRef<ReturnType<typeof animate> | null>(null)
  const settled = useRef(false)
  const settleFor = SETTLE.each + SETTLE.gap * (count - 1)
  const settle = () => {
    const seen = shown()
    if (settled.current) {
      if (!seen) {
        settled.current = false
        settling.current?.stop()
        clock.set(0)
      }
    } else if (seen && due()) {
      settled.current = true
      settling.current = animate(clock, settleFor, { duration: settleFor, ease: 'linear' })
    }
  }
  for (const value of watch) useMotionValueEvent(value, 'change', settle)
  useEffect(() => () => settling.current?.stop(), [])
  return clock
}

function offsetIn(el: HTMLElement, frame: HTMLElement) {
  let x = 0
  let y = 0
  for (let e: Element | null = el; e && e !== frame; e = (e as HTMLElement).offsetParent) {
    x += (e as HTMLElement).offsetLeft
    y += (e as HTMLElement).offsetTop
  }
  return { x, y }
}

export function HeroOpening(props: OpeningProps) {
  const reduce = useReducedMotion()
  return reduce ? <HeroOpeningStill /> : <HeroOpeningFlight {...props} />
}

interface OpeningProps {
  onLanded?: (landed: boolean) => void
}

export const HERO_TAIL = `(${((SCREENS + 1 - SCREENS * LAND) * 100).toFixed(3)}svh + max(0px, ${HOLD_MIN}px - ${HOLD_SCREENS * 100}svh))`

const SEED_PX = 12

function HeroOpeningStill() {
  return (
    <header id="top" className="grid min-h-[100svh] place-items-center px-4 pb-20 pt-32 text-center">
      <div className="grid justify-items-center gap-8">
        <p className="font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]">{HERO.kicker}</p>
        <h1 aria-label={HERO.year} className="font-serif text-[clamp(7rem,28vw,22rem)] leading-[0.85] tracking-tighter">
          <Year />
        </h1>
      </div>
    </header>
  )
}

function HeroOpeningFlight({ onLanded }: OpeningProps) {
  const timeline = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({ target: timeline, offset: ['start start', 'end end'] })
  const p = useGlide(scrollYProgress)

  const arrival = useMotionValue<Arrival>(ARRIVAL_GUESS)
  const yearOrigin = useMotionValue('37% 52%')
  const vanish = useMotionValue('50% 50%')

  const yearScale = useWithArrival(p, arrival, zoomAt)
  const markRotate = useTransform(p, ZOOM, [0, TURN])
  const yearOpacity = useTransform(p, [ZOOM[1] - at(0.22), ZOOM[1] - at(0.04)], [1, 0])
  const yearVisibility = useTransform(p, (v) => (v < ZOOM[1] + at(0.05) ? 'visible' : 'hidden'))
  const introOpacity = useTransform(p, [at(0.56), at(0.895)], [1, 0])
  const introY = useTransform(p, [at(0.56), at(0.895)], [0, -40])
  const glow = useTransform(p, [0, ZOOM[1], LAND, at(3.2)], [0.5, 1, 1, 0])
  const cueOpacity = useTransform(scrollYProgress, [0, at(0.11)], [1, 0])

  const seedScale = useWithArrival(p, arrival, pageScaleAt)
  const seedOpacity = useWithArrival(p, arrival, (v, a) => {
    const x = Math.min(1, unit(v, [a.start, LAND]) / 0.5)
    return 1 - (1 - x) * (1 - x)
  })
  const seatX = useTransform(SEAT, (s) => s.x)
  const seatY = useTransform(SEAT, (s) => s.y)
  const seatOrigin = useTransform(SEAT, (s) => `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`)

  const [landed, setLanded] = useState(false)
  const told = useRef<boolean | null>(null)
  const tell = (v: number) => {
    const now = v >= LAND - 0.0005
    if (told.current === now) return
    told.current = now
    setLanded(now)
    onLanded?.(now)
  }
  useMotionValueEvent(p, 'change', tell)
  useEffect(() => {
    tell(p.get())
  }, [])

  const frameRef = useRef<HTMLDivElement | null>(null)
  const yearRef = useRef<HTMLSpanElement | null>(null)
  const markRef = useRef<HTMLSpanElement | null>(null)
  const measureRef = useRef<() => void>(() => {})
  const lastP = useRef(0)
  useMotionValueEvent(p, 'change', (v) => {
    if (lastP.current < MELD[1] !== v < MELD[1]) requestAnimationFrame(() => measureRef.current())
    lastP.current = v
  })
  useMotionValueEvent(SEAT, 'change', () => measureRef.current())
  useLayoutEffect(() => {
    const frame = frameRef.current
    const year = yearRef.current
    const slot = markRef.current
    if (!frame || !year || !slot) return
    const measure = () => {
      const W = frame.clientWidth
      const H = frame.clientHeight
      if (!W || !H || !year.offsetWidth) return
      const s = offsetIn(slot, frame)
      const y = offsetIn(year, frame)
      const vx = s.x + slot.offsetWidth / 2
      const vy = s.y + slot.offsetHeight / 2
      yearOrigin.set(`${(vx - y.x).toFixed(2)}px ${(vy - y.y).toFixed(2)}px`)
      vanish.set(`${vx.toFixed(2)}px ${vy.toFixed(2)}px`)
      const dots = readDotOutline(slot.querySelectorAll('path'))
      if (!dots) return
      const seat = SEAT.get()
      const AIR = 24
      const half = SEED_PX / 2 + AIR
      const page = { l: seat.x - vx - half, t: seat.y - vy - half, r: seat.x - vx + half, b: seat.y - vy + half }
      const px = slot.offsetHeight / 256
      const glyphs = [
        { l: y.x - vx, t: s.y - vy, r: s.x - vx, b: s.y + slot.offsetHeight - vy },
        { l: s.x + slot.offsetWidth - vx, t: s.y - vy, r: y.x + year.offsetWidth - vx, b: s.y + slot.offsetHeight - vy },
      ]
      const corner = Math.max(Math.hypot(vx, vy), Math.hypot(W - vx, vy), Math.hypot(vx, H - vy), Math.hypot(W - vx, H - vy))
      arrival.set(
        planArrival(
          page,
          dots.map(([x, yy]) => [x * px, yy * px]),
          glyphs,
          corner,
        ),
      )
    }
    measureRef.current = measure
    measure()
    document.fonts?.ready.then(measure)
    const watch = new ResizeObserver(measure)
    watch.observe(frame)
    return () => watch.disconnect()
  }, [arrival, yearOrigin, vanish])

  return (
    <div
      id="top"
      className="pointer-events-none relative"
      style={{ height: `calc(${(SCREENS + 1) * 100}svh + max(0px, ${HOLD_MIN}px - ${HOLD_SCREENS * 100}svh))` }}
    >
      <div ref={timeline} aria-hidden className="absolute inset-x-0 top-0" style={{ height: `${(SCREENS + 1) * 100}svh` }} />
      <div ref={frameRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div
          aria-hidden
          className="absolute inset-0"
          style={{
            opacity: glow,
            background: FLIGHT_GLOW,
          }}
        />

        <header className="absolute inset-0 z-10 grid place-items-center" style={NAV_MASK}>
          <motion.p
            style={{ opacity: introOpacity, y: introY }}
            className="absolute top-[calc(18svh)] px-4 text-center font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]"
          >
            {HERO.kicker}
          </motion.p>

          <h1 className="select-none font-serif text-[min(clamp(7rem,28vw,24rem),42svh)] leading-[0.85] tracking-tighter">
            <span className="sr-only">{HERO.year}</span>
            <motion.span
              ref={yearRef}
              aria-hidden
              className="block"
              style={{ scale: yearScale, opacity: yearOpacity, visibility: yearVisibility, transformOrigin: yearOrigin }}
            >
              <Year markRef={markRef} rotate={markRotate} progress={p} />
            </motion.span>
          </h1>

          <motion.div aria-hidden style={{ opacity: cueOpacity }} className="absolute bottom-6 text-[color:var(--eo-fg3)]">
            <motion.svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.8, ease: 'easeInOut', repeat: Infinity }}
            >
              <path d="M12 4v15M6 13l6 6 6-6" />
            </motion.svg>
          </motion.div>
        </header>

        <motion.div aria-hidden className="absolute inset-0" style={{ scale: seedScale, opacity: seedOpacity, transformOrigin: seatOrigin }}>
          <motion.span
            className="absolute block rounded-full transition-opacity duration-300 ease-out"
            style={{
              left: seatX,
              top: seatY,
              width: SEED_PX,
              height: SEED_PX,
              x: '-50%',
              y: '-50%',
              background: 'var(--eo-chain-relay)',
              opacity: landed ? 0 : 1,
            }}
          />
        </motion.div>
      </div>
    </div>
  )
}

const STATEMENT_TEXT = `text-pretty font-serif text-[clamp(1.5rem,2.9vw,2.6rem)] leading-[1.22] tracking-tight text-[color:var(--eo-fg2)] md:text-balance [&_strong]:font-normal [@media(max-height:520px)]:text-[1.2rem]`

const MARK_SLOT = 'relative mx-[0.03em] inline-block h-[0.7em] w-[0.7em] self-center'

function Year({
  markRef,
  rotate,
  progress,
}: {
  markRef?: RefObject<HTMLSpanElement | null>
  rotate?: MotionValue<number>
  progress?: MotionValue<number>
}) {
  return (
    <span aria-hidden className="inline-flex items-baseline">
      2
      {progress ? (
        <MeldSlot markRef={markRef} rotate={rotate} progress={progress} />
      ) : (
        <span className={MARK_SLOT}>
          <PolkadotMark className="h-full w-full" />
        </span>
      )}
      26
    </span>
  )
}

function MeldSlot({
  markRef,
  rotate,
  progress,
}: {
  markRef?: RefObject<HTMLSpanElement | null>
  rotate?: MotionValue<number>
  progress: MotionValue<number>
}) {
  const [a, b] = MELD
  const width = useTransform(progress, [a + (b - a) * 0.25, b], ['0.41em', '0.7em'])
  return (
    <motion.span ref={markRef} style={{ width }} className="relative mx-[0.03em] inline-block h-[0.7em] self-center">
      <MeldingMark progress={progress} rotate={rotate} />
    </motion.span>
  )
}

function MeldingMark({ progress, rotate }: { progress: MotionValue<number>; rotate?: MotionValue<number> }) {
  const filterId = `goo${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [a, b] = MELD
  const span = b - a
  const within = (f: number) => a + span * f

  const [melding, setMelding] = useState(false)
  useMotionValueEvent(progress, 'change', (v) => setMelding(v > a && v < b))

  const blur = useTransform(progress, [a, within(0.35), within(0.75), b], [0, 9, 9, 0])
  const zeroOpacity = useTransform(progress, [within(0.15), within(0.7)], [1, 0])
  const zeroScale = useTransform(progress, [a, within(0.7)], [1, 1.12])

  return (
    <motion.svg
      viewBox="0 0 256 256"
      overflow="visible"
      className="absolute left-1/2 top-0 h-[0.7em] w-[0.7em]"
      style={{ x: '-50%', rotate }}
      fill="currentColor"
    >
      <defs>
        <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
          <motion.feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
        </filter>
      </defs>
      <g filter={melding ? `url(#${filterId})` : undefined}>
        <motion.text
          x={128}
          y={128}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="'DM Serif Display', Georgia, serif"
          fontSize={366}
          style={{ opacity: zeroOpacity, scale: zeroScale, transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          0
        </motion.text>
        {MARK_PATHS.map((d, i) => (
          <MeldDot key={i} d={d} progress={progress} range={[within(0.05 + i * 0.05), within(0.6 + i * 0.05)]} />
        ))}
      </g>
    </motion.svg>
  )
}

function MeldDot({ d, progress, range }: { d: string; progress: MotionValue<number>; range: [number, number] }) {
  const scale = useTransform(progress, range, [0, 1])
  const opacity = useTransform(progress, [range[0], range[0] + (range[1] - range[0]) * 0.3], [0, 1])
  return <motion.path d={d} style={{ scale, opacity, transformBox: 'fill-box', transformOrigin: 'center' }} />
}

function Sentence({
  children,
  clock,
  from,
  className = STATEMENT_TEXT,
}: {
  children: string
  clock: MotionValue<number>
  from: number
  className?: string
}) {
  const s = useTransform(clock, (t) => settleEase(unit(t, [from, from + SETTLE.each])))
  const y = useTransform(s, (v) => (1 - v) * SETTLE.rise)
  const filter = useTransform(s, (v) => {
    const px = (1 - v) * SETTLE.blur
    return px > 0.05 ? `blur(${px.toFixed(2)}px)` : 'none'
  })
  return (
    <motion.p className={className} style={{ opacity: s, y, filter }}>
      {rich(children)}
    </motion.p>
  )
}

export function ChapterOpener({ chapter, index }: { chapter: Chapter; index: number }) {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })

  if (reduce) {
    return (
      <section id={chapter.id} className="grid justify-items-center gap-6 px-4 py-32 text-center">
        <OpenerLockupStatic chapter={chapter} index={index} />
      </section>
    )
  }

  return (
    <section ref={ref} id={chapter.id} className="relative h-[150svh]">
      <div className="sticky top-0 grid h-[100svh] place-items-center overflow-hidden px-4 text-center">
        <OpenerLockup chapter={chapter} index={index} p={p} at={OPENER_AT} />
      </div>
    </section>
  )
}

export interface LockupTiming {
  slide: [number, number]
  halves: [number, number]
  kicker: [number, number]
  rule: [number, number]
}

const OPENER_AT: LockupTiming = { slide: [0.1, 0.62], halves: [0.1, 0.5], kicker: [0.55, 0.75], rule: [0.5, 0.9] }

const LOCKUP_TITLE = 'font-serif text-[clamp(2.8rem,9vw,8rem)] leading-[1] tracking-tight text-[color:var(--eo-fg)]'

export function OpenerLockup({ chapter, p, at }: { chapter: Chapter; index: number; p: MotionValue<number>; at: LockupTiming }) {
  const leftX = useTransform(p, at.slide, ['-55vw', '0vw'])
  const rightX = useTransform(p, at.slide, ['55vw', '0vw'])
  const halves = useTransform(p, at.halves, [0, 1])
  const kicker = useTransform(p, at.kicker, [0, 1])
  const rule = useTransform(p, at.rule, [0, 1])
  return (
    <div className="grid justify-items-center gap-6">
      <motion.p style={{ opacity: kicker }} className="font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]">
        {chapter.kicker}
      </motion.p>
      <h2 className={LOCKUP_TITLE}>
        <motion.span style={{ x: leftX, opacity: halves }} className="block sm:inline-block">
          {chapter.h}
        </motion.span>{' '}
        <motion.i style={{ x: rightX, opacity: halves }} className="block text-[color:var(--eo-fg3)] sm:inline-block">
          {chapter.hi}
        </motion.i>
      </h2>
      <motion.div style={{ scaleX: rule }} className="h-px w-40 bg-[color:var(--eo-fg)]" />
    </div>
  )
}

export function OpenerLockupStatic({ chapter }: { chapter: Chapter; index: number }) {
  return (
    <>
      <p className="font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]">
        {chapter.kicker}
      </p>
      <h2 className={LOCKUP_TITLE}>
        {chapter.h} <i className="text-[color:var(--eo-fg3)]">{chapter.hi}</i>
      </h2>
    </>
  )
}

export const DARK_TONE = {
  '--eo-bg': '#0f0f0f',
  '--eo-card': '#1c1917',
  '--eo-fg': '#fafaf9',
  '--eo-fg2': '#d6d3d1',
  '--eo-fg3': '#a8a29e',
  '--eo-line': 'rgba(250, 250, 249, 0.12)',
  '--eo-line-strong': 'rgba(250, 250, 249, 0.22)',
  '--eo-data': '#8fcbb0',
  '--eo-panel': '#171717',
  '--eo-raise': '#222222',
  '--eo-test': '#fbbf24',
  '--eo-chain-relay': '#8ec899',
  '--eo-chain-hub': '#a8bffc',
  '--eo-chain-coretime': '#bdaf6b',
  '--eo-chain-bridge': '#64bdd2',
  '--eo-chain-collectives': '#edb387',
  '--eo-chain-people': '#c2b7f7',
  '--eo-chain-bulletin': '#66c1b2',
} as const

export const LIGHT_TONE: Record<keyof typeof DARK_TONE, string> = {
  '--eo-bg': '#fafaf9',
  '--eo-card': '#ffffff',
  '--eo-fg': '#1c1917',
  '--eo-fg2': '#57534e',
  '--eo-fg3': '#78716c',
  '--eo-line': 'rgba(28, 25, 23, 0.12)',
  '--eo-line-strong': 'rgba(28, 25, 23, 0.22)',
  '--eo-data': '#047857',
  '--eo-panel': '#ffffff',
  '--eo-raise': '#f3f3f2',
  '--eo-test': '#b45309',
  '--eo-chain-relay': '#3d7149',
  '--eo-chain-hub': '#4e6194',
  '--eo-chain-coretime': '#706323',
  '--eo-chain-bridge': '#0e6f81',
  '--eo-chain-collectives': '#87562f',
  '--eo-chain-people': '#645a90',
  '--eo-chain-bulletin': '#127367',
}

const SCENE_SPRING = { stiffness: 90, damping: 24, mass: 0.6, restDelta: 0.0002 }

export function useSceneProgress(raw: MotionValue<number>) {
  const smooth = useSpring(raw, SCENE_SPRING)
  const last = useRef(raw.get())
  useMotionValueEvent(raw, 'change', (v) => {
    if (Math.abs(v - last.current) > 0.15) smooth.jump(v)
    last.current = v
  })
  return smooth
}

export interface ToneOpener {
  ref: RefObject<HTMLElement | null>
  flip: number
  header: [number, number]
}

const HEADER_KEYS = ['--eo-bg', '--eo-fg', '--eo-fg3', '--eo-line', '--eo-line-strong'] as const

function toneStyle<K extends keyof typeof DARK_TONE>(keys: readonly K[], values: MotionValue<string>[]) {
  const style: Record<string, MotionValue<string>> = {}
  keys.forEach((k, i) => {
    style[k] = values[i]
  })
  return style as unknown as MotionStyle
}

export function useToneFlip(
  target: RefObject<HTMLElement | null>,
  opener: ToneOpener,
): { page: MotionStyle | CSSProperties; header: MotionStyle | CSSProperties } {
  const reduce = useReducedMotion()
  const { scrollYProgress: boxRaw } = useScroll({ target: opener.ref, offset: ['start start', 'end end'] })
  const box = useSceneProgress(boxRaw)
  const { scrollYProgress: exit } = useScroll({ target, offset: ['end 0.6', 'end 0.3'] })
  const t = useTransform([box, exit] as MotionValue<number>[], ([b, x]: number[]) => (b >= opener.flip ? 1 : 0) * (1 - x))
  const h = useTransform([box, exit] as MotionValue<number>[], ([b, x]: number[]) => unit(b, opener.header) * (1 - x))
  const keys = Object.keys(DARK_TONE) as (keyof typeof DARK_TONE)[]
  const values = keys.map((k) =>
    useTransform(t, [0, 1], [DARK_TONE[k], LIGHT_TONE[k]]),
  )
  const headerValues = HEADER_KEYS.map((k) =>
    useTransform(h, [0, 1], [DARK_TONE[k], LIGHT_TONE[k]]),
  )

  const lightUnder = useMotionValue(0)
  const { scrollY } = useScroll()
  useEffect(() => {
    if (!reduce) return
    const NAV = 56
    const check = () => {
      const section = target.current
      if (!section) return
      const dark = opener.ref.current?.querySelector('[data-tone="dark"]')
      const from = dark ? dark.getBoundingClientRect().bottom : section.getBoundingClientRect().top
      lightUnder.set(from <= NAV && section.getBoundingClientRect().bottom > NAV ? 1 : 0)
    }
    check()
    return scrollY.on('change', check)
  }, [reduce, target, opener.ref, scrollY, lightUnder])
  const stepValues = HEADER_KEYS.map((k) =>
    useTransform(lightUnder, (v) => (v ? LIGHT_TONE[k] : DARK_TONE[k])),
  )

  if (reduce) return { page: DARK_TONE as CSSProperties, header: toneStyle(HEADER_KEYS, stepValues) }
  return { page: toneStyle(keys, values), header: toneStyle(HEADER_KEYS, headerValues) }
}

export function LightSection({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  if (!reduce) return <>{children}</>
  return (
    <div style={{ ...(LIGHT_TONE as CSSProperties), background: LIGHT_TONE['--eo-bg'], color: LIGHT_TONE['--eo-fg'] }}>
      {children}
    </div>
  )
}

const CLOSE_SCREENS = 3
const CLOSE = {
  zoom: [0, 0.55] as [number, number],
  settle: [0.55, 0.7] as [number, number],
  move: [0.5, 0.7] as [number, number],
  year: [0.585, 0.685] as [number, number],
  into: [0.6, 0.7] as [number, number],
  kicker: [0.63, 0.7] as [number, number],
  body: 0.7,
  bodyShown: 0.6,
  hold: 0.85,
}
const CLOSE_LANDED = 0.9
const CLOSE_HOLD_MIN = 360

const CLOSE_REST = (() => {
  const zoom = CLOSE.zoom[1] - CLOSE.zoom[0]
  const settle = CLOSE.settle[1] - CLOSE.settle[0]
  return settle / (settle + 2 * zoom)
})()

const pullBackAt = (v: number) => {
  if (v <= CLOSE.zoom[1]) return 1 - (1 - CLOSE_REST) * unit(v, CLOSE.zoom)
  const left = 1 - unit(v, CLOSE.settle)
  return CLOSE_REST * left * left
}

interface ClosePlace {
  far: number
  dx: number
  dy: number
}

const CLOSE_GUESS: ClosePlace = { far: 20, dx: 0, dy: 0 }

function clearScale(dots: [number, number][], w: number, h: number, turn: number) {
  const cos = Math.cos((turn * Math.PI) / 180)
  const sin = Math.sin((turn * Math.PI) / 180)
  let scale = 1
  for (const [x, y] of dots) {
    const px = Math.abs(x * cos - y * sin)
    const py = Math.abs(x * sin + y * cos)
    scale = Math.max(scale, Math.min(w / 2 / px, h / 2 / py))
  }
  return scale * CLEAR
}

const CLOSING_YEAR =
  'select-none font-serif text-[min(28vw,22svh)] leading-[0.85] tracking-tighter text-[color:var(--eo-fg)] sm:text-[min(clamp(4.5rem,19vw,20rem),36svh)]'
const CLOSING_LINE = 'text-balance text-body-lg font-light text-[color:var(--eo-fg2)]'
const CLOSING_KICKER = 'font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]'
const CLOSING_PLANE = 'inline-flex flex-col items-center gap-[0.04em] sm:flex-row sm:items-baseline sm:gap-[0.2em]'

const closingSentences = (body: string) =>
  body
    .split('\n')
    .flatMap((line) => line.match(/[^.!?]+[.!?]+/g) ?? [line])
    .map((sentence) => sentence.trim())
    .filter(Boolean)

export function ClosingReveal(props: { chapter: Chapter; index: number }) {
  const reduce = useReducedMotion()
  return reduce ? <ClosingStill {...props} /> : <ClosingPullBack {...props} />
}

function splitYear(year: string): [string, string] {
  const zero = year.indexOf('0')
  return [year.slice(0, zero), year.slice(zero + 1)]
}

function ClosingStill({ chapter, index }: { chapter: Chapter; index: number }) {
  const [before, after] = splitYear(chapter.hi)
  return (
    <section
      id={chapter.id}
      data-chapter={index}
      aria-labelledby={`${chapter.id}-h`}
      className="grid justify-items-center gap-6 px-4 py-40 text-center md:gap-8"
    >
      {chapter.kicker && <p className={CLOSING_KICKER}>{chapter.kicker}</p>}
      <h2 id={`${chapter.id}-h`} className={CLOSING_YEAR}>
        <span className="sr-only">{`${chapter.h} ${chapter.hi}`.trim()}</span>
        <span aria-hidden className={CLOSING_PLANE}>
          {chapter.h && <span>{chapter.h}</span>}
          <span className="inline-flex items-baseline">
            {before}
            <span className={MARK_SLOT}>
              <PolkadotMark className="h-full w-full" />
            </span>
            {after}
          </span>
        </span>
      </h2>
      <div className="grid max-w-[46ch] gap-1">
        {closingSentences(chapter.body).map((sentence, i) => (
          <p key={i} className={CLOSING_LINE}>
            {rich(sentence)}
          </p>
        ))}
      </div>
    </section>
  )
}

function ClosingPullBack({ chapter, index }: { chapter: Chapter; index: number }) {
  const timeline = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({ target: timeline, offset: ['start start', 'end end'] })
  const p = useGlide(scrollYProgress, CLOSE_SCREENS)

  const place = useMotionValue<ClosePlace>(CLOSE_GUESS)
  const origin = useMotionValue('50% 50%')

  const scale = useWithArrival(p, place, (v, a) => a.far ** pullBackAt(v))
  const rotate = useTransform(p, (v) => TURN * pullBackAt(v))
  const moved = (v: number) => {
    const t = unit(v, CLOSE.move)
    return t * t * (3 - 2 * t)
  }
  const x = useWithArrival(p, place, (v, a) => a.dx * (1 - moved(v)))
  const y = useWithArrival(p, place, (v, a) => a.dy * (1 - moved(v)))
  const markOpacity = useTransform(p, [CLOSE.zoom[0], CLOSE.zoom[0] + 0.02], [0, 1])
  const planeVisibility = useTransform(p, (v) => (v > CLOSE.zoom[0] ? 'visible' : 'hidden'))
  const kickerOpacity = useTransform(p, CLOSE.kicker, [0, 1])
  const kickerY = useTransform(p, CLOSE.kicker, [10, 0])
  const drift = useTransform(p, (v) => `${(-DRIFT * unit(v, [CLOSE.body, 1])).toFixed(3)}svh`)

  const sentences = closingSentences(chapter.body)
  const clock = useSettleClock(
    sentences.length,
    () => p.get() >= CLOSE.bodyShown,
    () => scrollYProgress.get() >= CLOSE.body,
    [scrollYProgress, p],
  )
  const bodyOpacity = useTransform(p, [CLOSE.bodyShown + 0.02, CLOSE.body - 0.02], [0, 1])

  const frameRef = useRef<HTMLDivElement | null>(null)
  const planeRef = useRef<HTMLSpanElement | null>(null)
  const slotRef = useRef<HTMLSpanElement | null>(null)
  useLayoutEffect(() => {
    const frame = frameRef.current
    const plane = planeRef.current
    const slot = slotRef.current
    if (!frame || !plane || !slot) return
    const measure = () => {
      const W = frame.clientWidth
      const H = frame.clientHeight
      if (!W || !H || !slot.offsetHeight) return
      const s = offsetIn(slot, frame)
      const pl = offsetIn(plane, frame)
      const cx = s.x + slot.offsetWidth / 2
      const cy = s.y + slot.offsetHeight / 2
      origin.set(`${(cx - pl.x).toFixed(2)}px ${(cy - pl.y).toFixed(2)}px`)
      const dots = readDotOutline(slot.querySelectorAll('path'))
      if (!dots) return
      const px = slot.offsetHeight / 256
      place.set({
        far: clearScale(
          dots.map(([dx, dy]) => [dx * px, dy * px]),
          W,
          H,
          TURN,
        ),
        dx: W / 2 - cx,
        dy: H / 2 - cy,
      })
    }
    measure()
    document.fonts?.ready.then(measure)
    const watch = new ResizeObserver(measure)
    watch.observe(frame)
    watch.observe(plane)
    return () => watch.disconnect()
  }, [place, origin])

  const [before, after] = splitYear(chapter.hi)

  return (
    <section
      data-chapter={index}
      aria-labelledby={`${chapter.id}-h`}
      className="relative"
      style={{
        height: `calc(${(CLOSE_SCREENS + 1) * 100}svh + max(0px, ${CLOSE_HOLD_MIN}px - ${(1 - CLOSE.hold) * CLOSE_SCREENS * 100}svh))`,
      }}
    >
      <div ref={timeline} aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: `${(CLOSE_SCREENS + 1) * 100}svh` }} />
      <span id={chapter.id} className="absolute left-0 h-px w-px" style={{ top: `${CLOSE_LANDED * CLOSE_SCREENS * 100}svh` }} />
      <div ref={frameRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0" style={NAV_MASK}>
          <motion.div style={{ y: drift }} className="grid h-full place-items-center px-4 pt-14 text-center">
            <div className="grid justify-items-center gap-6 md:gap-8 [@media(max-height:520px)]:gap-3">
              {chapter.kicker && (
                <motion.p style={{ opacity: kickerOpacity, y: kickerY }} className={CLOSING_KICKER}>
                  {chapter.kicker}
                </motion.p>
              )}
              <h2 id={`${chapter.id}-h`} className={CLOSING_YEAR}>
                <span className="sr-only">{`${chapter.h} ${chapter.hi}`.trim()}</span>
                <motion.span
                  ref={planeRef}
                  aria-hidden
                  className={CLOSING_PLANE}
                  style={{ scale, x, y, visibility: planeVisibility, transformOrigin: origin }}
                >
                  {chapter.h && (
                    <ComesIntoFocus p={p} range={CLOSE.into}>
                      {chapter.h}
                    </ComesIntoFocus>
                  )}
                  <span className="inline-flex items-baseline">
                    <ComesIntoFocus p={p} range={CLOSE.year}>
                      {before}
                    </ComesIntoFocus>
                    <span ref={slotRef} className={MARK_SLOT}>
                      <motion.svg
                        viewBox="0 0 256 256"
                        overflow="visible"
                        fill="currentColor"
                        className="absolute inset-0 h-full w-full"
                        style={{ rotate, opacity: markOpacity }}
                      >
                        {MARK_PATHS.map((d, i) => (
                          <path key={i} d={d} />
                        ))}
                      </motion.svg>
                    </span>
                    <ComesIntoFocus p={p} range={CLOSE.year}>
                      {after}
                    </ComesIntoFocus>
                  </span>
                </motion.span>
              </h2>
              <motion.div style={{ opacity: bodyOpacity }} className="grid max-w-[46ch] gap-1">
                {sentences.map((sentence, i) => (
                  <Sentence key={i} clock={clock} from={i * SETTLE.gap} className={CLOSING_LINE}>
                    {sentence}
                  </Sentence>
                ))}
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function ComesIntoFocus({ children, p, range }: { children: string; p: MotionValue<number>; range: [number, number] }) {
  const f = useTransform(p, (v) => unit(v, range))
  const far = useTransform(f, [0, 0.25, 0.6], [0, 1, 0])
  const near = useTransform(f, [0.25, 0.6, 0.9], [0, 1, 0])
  const sharp = useTransform(f, [0.6, 1], [0, 1])
  return (
    <span className="relative inline-block">
      <motion.span className="absolute inset-0 text-transparent" style={{ opacity: far, textShadow: '0 0 0.1em var(--eo-fg)' }}>
        {children}
      </motion.span>
      <motion.span className="absolute inset-0 text-transparent" style={{ opacity: near, textShadow: '0 0 0.03em var(--eo-fg)' }}>
        {children}
      </motion.span>
      <motion.span className="inline-block" style={{ opacity: sharp }}>
        {children}
      </motion.span>
    </span>
  )
}
