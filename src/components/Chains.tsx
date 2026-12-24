import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { motion, motionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import {
  CHAINS,
  CHAIN_FIT,
  CHAIN_INTRO,
  CHAIN_YEAR,
  CHAPTERS,
  type Chain,
  type ChainId,
} from '../content'
import { T } from './charts'
import { ASSEMBLY } from './ChainPulse'
import { ChainMap, ChainMark, ChainStrip, HEADER_PX, STRIP_PX, below, type Focus } from './ChainMap'
import { flyMark } from './ChainFlight'
import { ChainBody, ChainFit, LANDING } from './ChainSections'
import { ChainYear } from './ChainYear'
import { SEAT, chainColour } from './chainGeometry'
import { HERO_TAIL } from './scenes'
import { useMedia } from './primitives'
import { useReading } from './reading'

const INTRO = CHAPTERS.findIndex((c) => c.id === 'intro')
const ACT = CHAPTERS.findIndex((c) => c.id === 'chains')

const GREYED = 'lg:transition-opacity lg:duration-700 lg:ease-premium lg:data-[on=false]:[&:not(:focus-within)]:opacity-75 motion-reduce:transition-none'

const SIZE = {
  name: 'clamp(2.75rem, 5vw, 4.5rem)',
  line: 'clamp(1.125rem, 1.45vw, 1.375rem)',
}

const FIT_CHAINS: readonly ChainId[] = ['bulletin', 'hub', 'people']

const DOCK = 'transform 700ms cubic-bezier(0.32, 0.72, 0, 1)'
const LEAVE = 'opacity 180ms ease-in'
const ENTER = 'opacity 420ms ease-out 160ms'
const WORDS_IN_MS = 420
const BLINK = { out: 160, in: 240 }
const BEAT_SVH = 100
const BEAT_WEIGHTS = CHAIN_INTRO.map((_, i) => (i === 0 ? 1.5 : 1))
const BEAT_TOTAL = BEAT_WEIGHTS.reduce((a, b) => a + b, 0)
const ZERO = motionValue(0)

type Stop = ChainId | 'stage'

const ChainSection = memo(function ChainSection({
  chain,
  on,
  clear,
  markHidden,
  onRef,
  onMark,
}: {
  chain: Chain
  on: boolean
  clear: number
  markHidden: boolean
  onRef: (el: HTMLElement | null) => void
  onMark: (el: HTMLElement | null) => void
}) {
  return (
    <section
      ref={onRef}
      id={chain.id}
      aria-labelledby={`${chain.id}-name`}
      data-on={on}
      style={{ '--eo-data': chainColour(chain.id), scrollMarginTop: below(clear) } as CSSProperties}
      className={`grid gap-8 px-4 pb-20 pt-8 lg:px-0 lg:pb-32 lg:pt-8 ${GREYED} ${markHidden ? '!opacity-100 !transition-none' : ''}`}
    >
      <header className="grid gap-5">
        <span ref={onMark} className="block h-11 w-11" style={{ visibility: markHidden ? 'hidden' : undefined }}>
          <ChainMark id={chain.id} />
        </span>
        <h2 id={`${chain.id}-name`} tabIndex={-1} className={`font-serif leading-none tracking-tight text-[color:var(--eo-fg)] ${LANDING}`} style={{ fontSize: SIZE.name }}>
          {chain.name}
        </h2>
        <p className={`max-w-[40ch] lg:max-w-[56ch] text-pretty font-serif leading-[1.3] tracking-tight text-[color:var(--eo-fg)]`} style={{ fontSize: SIZE.line }}>
          {chain.role}
        </p>
      </header>
      <ChainBody id={chain.id} clear={clear} />
    </section>
  )
})

const Sections = memo(function Sections({
  active,
  flying,
  clear,
  sectionRef,
  markRef,
  onGo,
  withFit = true,
}: {
  withFit?: boolean
  active: number
  flying: ChainId | null
  clear: number
  sectionRef: readonly ((el: HTMLElement | null) => void)[]
  markRef: readonly ((el: HTMLElement | null) => void)[]
  onGo: (id: ChainId) => void
}) {
  return (
    <>
      <ChainYear on={active < 0} clear={clear} className={GREYED} onGo={onGo} />
      {CHAINS.map((chain, i) => (
        <div key={chain.id}>
          <ChainSection chain={chain} on={i === active} clear={clear} markHidden={flying === chain.id} onRef={sectionRef[i]} onMark={markRef[i]} />
          {withFit && chain.id === 'bulletin' && <ChainFit clear={clear} onRef={sectionRef[CHAINS.length]} />}
        </div>
      ))}
    </>
  )
})

const intro = CHAPTERS[INTRO]

function IntroSaid() {
  return (
    <>
      {intro && (
        <h2 id="intro-title" tabIndex={-1} className="sr-only">
          {intro.h} {intro.hi}
        </h2>
      )}
      <ol className="sr-only">
        {CHAIN_INTRO.map((b) => (
          <li key={b.text}>
            {b.text} {b.more}
          </li>
        ))}
      </ol>
    </>
  )
}

function BeatLine({ of: text, through }: { of: RefObject<HTMLElement | null>; through: MotionValue<number> }) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = text.current
    if (!el) return
    const measure = () => {
      const range = document.createRange()
      range.selectNodeContents(el)
      setWidth(Math.round(Math.max(0, ...Array.from(range.getClientRects(), (r) => r.width))))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    void document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [text])
  return (
    <span aria-hidden className="relative block h-px overflow-hidden rounded-full bg-[color:var(--eo-line-strong)]" style={{ width: width || '6rem' }}>
      <motion.span className="absolute inset-0 origin-left bg-[color:var(--eo-fg)]" style={{ scaleX: through }} />
    </span>
  )
}

function Beat({ text, more, on, through, style }: { text: string; more?: string; on: boolean; through: MotionValue<number>; style: CSSProperties }) {
  const words = useRef<HTMLParagraphElement | null>(null)
  return (
    <div aria-hidden className="grid justify-items-center gap-3 self-start [grid-area:1/1]" style={style}>
      <p
        ref={words}
        className="text-balance font-serif text-[clamp(1.4rem,2.4vw,2.2rem)] leading-[1.12] tracking-tight text-[color:var(--eo-fg)] lg:max-w-[60ch] [@media(max-height:780px)]:text-[clamp(1.4rem,3.4svh,1.75rem)]"
      >
        {text}
      </p>
      <BeatLine of={words} through={on ? through : ZERO} />
      {more && <p className="max-w-[44ch] text-balance pt-1 text-[14px] leading-[1.45] text-[color:var(--eo-fg2)] lg:max-w-none lg:text-[15px]">{more}</p>}
    </div>
  )
}

function StageText({ beat, through, reduce, assembled }: { beat: number; through: MotionValue<number>; reduce: boolean; assembled: boolean }) {
  const fade = (on: boolean): CSSProperties =>
    reduce
      ? { opacity: on ? 1 : 0 }
      : {
          opacity: on ? 1 : 0,
          transform: on ? 'translateY(0)' : 'translateY(8px)',
          transition: on ? 'opacity 320ms ease-out 160ms, transform 320ms ease-out 160ms' : 'opacity 160ms ease-in, transform 160ms ease-in',
        }
  const appear: CSSProperties = reduce ? {} : { opacity: assembled ? 1 : 0, transition: assembled ? `opacity ${WORDS_IN_MS}ms ease-out` : 'none' }
  return (
    <div className="grid w-full justify-items-center text-center" style={appear}>
      {CHAIN_INTRO.map((b, i) => (
        <Beat key={b.text} text={b.text} more={b.more} on={i === beat} through={through} style={fade(i === beat)} />
      ))}
    </div>
  )
}

const DOCK_AT = 0.3
const DOCK_LEAD_SVH = Math.round((1 - DOCK_AT) * 100)
const DOCK_EARLY = 0.08
const DOCK_MS = 700

const DOWN_KEYS = new Set(['ArrowDown', 'PageDown', 'End', ' ', 'Spacebar'])
const SCROLLED_MS = 1500

function useDockHold(docked: boolean, on: boolean, sections: RefObject<HTMLElement | null>) {
  const last = useRef({ scrolled: -Infinity, jumped: -Infinity })
  useEffect(() => {
    if (!on) return
    const scrolled = () => void (last.current.scrolled = performance.now())
    const jumped = () => void (last.current.jumped = performance.now())
    const onWheel = (e: WheelEvent) => e.deltaY > 0 && scrolled()
    const onKey = (e: KeyboardEvent) => DOWN_KEYS.has(e.key) && scrolled()
    let touchY = 0
    const onTouchStart = (e: TouchEvent) => void (touchY = e.touches[0]?.clientY ?? 0)
    const onTouchMove = (e: TouchEvent) => touchY - (e.touches[0]?.clientY ?? touchY) > 8 && scrolled()
    const onClick = (e: MouseEvent) => e.target instanceof Element && e.target.closest('a[href^="#"], button') && jumped()
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('click', onClick, true)
    window.addEventListener('popstate', jumped)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', jumped)
    }
  }, [on])
  useEffect(() => {
    const el = sections.current
    if (!docked || !on || !el) return
    const [top, h] = [el.getBoundingClientRect().top, window.innerHeight]
    const { scrolled, jumped } = last.current
    const scrolledIn = scrolled > jumped && performance.now() - scrolled < SCROLLED_MS
    if (top < h * (scrolledIn ? -0.5 : DOCK_AT - 0.15)) return
    const first = el.querySelector<HTMLElement>('section') ?? el
    const target = Math.round(window.scrollY + first.getBoundingClientRect().top - HEADER_PX)
    const release = holdScroll(target, DOCK_MS + 150)
    const stopGlide = glideTo(target, DOCK_MS)
    return () => {
      stopGlide()
      release()
    }
  }, [docked, on, sections])
}

function glideTo(y: number, ms: number) {
  const from = window.scrollY
  const distance = y - from
  if (Math.abs(distance) < 2) return () => {}
  const began = performance.now()
  let frame = 0
  const curve = (t: number) => 1 - (1 - t) ** 3.2
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / ms)
    window.scrollTo({ top: Math.round(from + distance * curve(t)), behavior: 'instant' as ScrollBehavior })
    if (t < 1) frame = requestAnimationFrame(step)
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('touchstart', stop)
  }
  const onWheel = (e: WheelEvent) => e.deltaY < 0 && stop()
  const onKey = (e: KeyboardEvent) => (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home') && stop()
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('touchstart', stop, { passive: true })
  frame = requestAnimationFrame(step)
  return stop
}

function useDocked(sections: RefObject<HTMLElement | null>, wide: boolean) {
  const [docked, setDocked] = useState(false)
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const el = sections.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      const h = window.innerHeight
      const at = wide ? DOCK_AT + DOCK_EARLY : 0.85
      setDocked((was) => (was ? top < h * (at + 0.1) : top < h * at))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [sections, wide])
  return docked
}

function useEnded(body: RefObject<HTMLElement | null>) {
  const [ended, setEnded] = useState(false)
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const el = body.current
      if (!el) return
      const bottom = el.getBoundingClientRect().bottom
      const h = window.innerHeight
      setEnded((was) => (was ? bottom < h * 0.8 : bottom < h * 0.7))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [body])
  return ended
}

function useAssembled(start: boolean, reduce: boolean) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!start) return setDone(false)
    if (reduce) return setDone(true)
    const t = window.setTimeout(() => setDone(true), ASSEMBLY.alive)
    return () => window.clearTimeout(t)
  }, [start, reduce])
  return done
}

const SETTLE_MS = ASSEMBLY.alive

function holdScroll(pin: number, ms: number) {
  let lastTouch = 0
  const atPin = () => window.scrollY >= pin - 1
  const onWheel = (e: WheelEvent) => {
    if (e.deltaY <= 0) return
    if (atPin()) e.preventDefault()
  }
  const onTouchStart = (e: TouchEvent) => void (lastTouch = e.touches[0]?.clientY ?? 0)
  const onTouchMove = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY ?? 0
    const down = y < lastTouch
    lastTouch = y
    if (!down) return
    if (atPin()) e.preventDefault()
  }
  const onKey = (e: KeyboardEvent) => {
    if (!DOWN_KEYS.has(e.key) || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
    if (atPin()) e.preventDefault()
  }
  const onScroll = () => {
    if (window.scrollY > pin + 1) window.scrollTo({ top: pin, behavior: 'instant' as ScrollBehavior })
  }
  const release = () => {
    window.clearTimeout(watch)
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('scroll', onScroll)
  }
  const watch = window.setTimeout(release, ms)
  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  return release
}

function useSettle(start: boolean, reduce: boolean, track: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!start || reduce) return
    const el = track.current
    if (!el) return
    const box = el.getBoundingClientRect()
    if (box.bottom < window.innerHeight) return
    const pin = Math.round(window.scrollY + box.top - HEADER_PX)
    return holdScroll(pin, SETTLE_MS)
  }, [start, reduce, track])
}

function beatAt(v: number) {
  let from = 0
  for (let i = 0; i < BEAT_WEIGHTS.length; i++) {
    const share = BEAT_WEIGHTS[i] / BEAT_TOTAL
    if (v < from + share || i === BEAT_WEIGHTS.length - 1) return { at: i, through: Math.min(1, Math.max(0, (v - from) / share)) }
    from += share
  }
  return { at: 0, through: 0 }
}

function useBeat(track: RefObject<HTMLElement | null>) {
  const { scrollYProgress } = useScroll({ target: track, offset: [`start ${HEADER_PX}px`, 'end end'] })
  const [beat, setBeat] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setBeat(beatAt(v).at))
  const through = useTransform(scrollYProgress, (v) => beatAt(v).through)
  return { beat, through }
}

function offsetIn(el: HTMLElement, frame: HTMLElement) {
  let [x, y] = [0, 0]
  for (let e: HTMLElement | null = el; e && e !== frame; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { x, y }
}

const GAP = 24
const MAP_PX = { stage: 760, docked: 520, dockedWide: 560, least: 200 }
const STAGE_OVER_DOCK = 1.15
const FOOT = -0.08

interface Wide {
  size: number
  large: number
  dx: number
  dy: number
  text: { left: number; top: number; width: number }
}

function useWideLayout(on: boolean, wrap: RefObject<HTMLElement | null>, aside: RefObject<HTMLElement | null>, dock: RefObject<HTMLElement | null>, words: RefObject<HTMLElement | null>) {
  const [layout, setLayout] = useState<Wide>({ size: 0, large: 0, dx: 0, dy: 0, text: { left: 0, top: 0, width: 640 } })
  useLayoutEffect(() => {
    const [w, a, d, t] = [wrap.current, aside.current, dock.current, words.current]
    if (!on || !w || !a || !d || !t) return
    const read = () => {
      const [page, column] = [w.getBoundingClientRect(), a.getBoundingClientRect()]
      const [height, width] = [a.clientHeight, a.clientWidth]
      const textWidth = Math.min(page.width - 96, 720)
      const large = Math.max(MAP_PX.least, Math.min(MAP_PX.stage, page.width - 96, (height - t.offsetHeight - 24) / (1 - FOOT)))
      const size = Math.max(
        MAP_PX.least,
        Math.min(width, window.innerWidth >= 1600 ? MAP_PX.dockedWide : MAP_PX.docked, height - d.offsetHeight - GAP - 32, large / STAGE_OVER_DOCK),
      )
      const mapTop = (height - (size + GAP + d.offsetHeight)) / 2
      const stageTop = Math.max(12, (height - (large * (1 - FOOT) + t.offsetHeight)) / 2)
      const middle = page.left + page.width / 2 - column.left
      setLayout({
        size,
        large,
        dx: middle - large / 2 - (width - size) / 2,
        dy: stageTop - mapTop,
        text: { left: middle - textWidth / 2, top: stageTop + large * (1 - FOOT), width: textWidth },
      })
      SEAT.set({ x: column.left + middle, y: HEADER_PX + stageTop + large / 2 })
    }
    const ro = new ResizeObserver(read)
    ro.observe(w)
    ro.observe(a)
    ro.observe(d)
    ro.observe(t)
    read()
    return () => ro.disconnect()
  }, [on, wrap, aside, dock, words])
  return layout
}

function useNarrowLayout(on: boolean, frame: RefObject<HTMLElement | null>, slot: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState(0)
  useLayoutEffect(() => {
    const [f, s] = [frame.current, slot.current]
    if (!on || !f || !s) return
    const read = () => {
      const next = Math.max(MAP_PX.least, Math.min(f.clientWidth - 32, MAP_PX.stage, s.clientHeight - 8))
      setSize(next)
      const box = f.getBoundingClientRect()
      SEAT.set({ x: box.left + f.clientWidth / 2, y: HEADER_PX + offsetIn(s, f).y + s.clientHeight / 2 })
    }
    const ro = new ResizeObserver(read)
    ro.observe(f)
    ro.observe(s)
    read()
    return () => ro.disconnect()
  }, [on, frame, slot])
  return size
}

function useGone(el: RefObject<HTMLElement | null>, on: boolean) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const node = el.current
    if (!on || !node) return
    let frame = 0
    const read = () => {
      frame = 0
      setGone(node.getBoundingClientRect().bottom < HEADER_PX)
    }
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', soon, { passive: true })
    window.addEventListener('resize', soon)
    return () => {
      window.removeEventListener('scroll', soon)
      window.removeEventListener('resize', soon)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [el, on])
  return gone
}

function focusSoon(el: HTMLElement | null, tries = 12) {
  if (!el) return
  el.focus({ preventScroll: true })
  if (document.activeElement !== el && tries > 0) requestAnimationFrame(() => focusSoon(el, tries - 1))
}

export function Chains({ start }: { start: boolean }) {
  const wrap = useRef<HTMLDivElement | null>(null)
  const track = useRef<HTMLDivElement | null>(null)
  const aside = useRef<HTMLElement | null>(null)
  const dock = useRef<HTMLDivElement | null>(null)
  const words = useRef<HTMLDivElement | null>(null)
  const frame = useRef<HTMLDivElement | null>(null)
  const slot = useRef<HTMLDivElement | null>(null)
  const mapBox = useRef<HTMLDivElement | null>(null)
  const body = useRef<HTMLDivElement | null>(null)
  const sections = useRef<(HTMLElement | null)[]>([])
  const marks = useRef<(HTMLElement | null)[]>([])
  const sectionRef = useMemo(() => Array.from({ length: CHAINS.length + 1 }, (_, i) => (el: HTMLElement | null) => void (sections.current[i] = el)), [])
  const markRef = useMemo(() => CHAINS.map((_, i) => (el: HTMLElement | null) => void (marks.current[i] = el)), [])

  const wide = useMedia('(min-width: 1024px)')
  const reduce = Boolean(useReducedMotion())
  const active = useReading(sections)
  const fit = active === CHAINS.length
  const current = active >= 0 && !fit ? CHAINS[active].id : null
  const docked = useDocked(body, wide)
  useDockHold(docked, wide && !reduce, body)
  const ended = useEnded(body)
  const { beat, through } = useBeat(track)
  const assembled = useAssembled(start, reduce)
  useSettle(start, reduce, track)
  const focus: Focus = beat === CHAIN_INTRO.length - 1 ? 'lift' : CHAIN_INTRO[beat]?.focus ?? 'all'
  const layout = useWideLayout(wide, wrap, aside, dock, words)
  const narrowSize = useNarrowLayout(!wide, frame, slot)
  const gone = useGone(mapBox, !wide)
  const clear = wide ? HEADER_PX : HEADER_PX + STRIP_PX
  const staged = wide && !docked

  const { scrollYProgress: leaving } = useScroll({ target: track, offset: ['end end', `end ${HEADER_PX}px`] })
  const shrink = useTransform(leaving, [0, 1], [1, 0.6])
  const thin = useTransform(leaving, [0, 0.7, 1], [1, 1, 0])

  const [flying, setFlying] = useState<ChainId | null>(null)
  const stopFlight = useRef<(() => void) | null>(null)
  const [blink, setBlink] = useState(false)
  const blinking = useRef(0)
  useEffect(
    () => () => {
      stopFlight.current?.()
      window.clearTimeout(blinking.current)
    },
    [],
  )

  const live = useRef({ wide, reduce })
  live.current = { wide, reduce }

  const go = useCallback((stop: Stop, from?: DOMRect) => {
    const { wide, reduce } = live.current
    const i = CHAINS.findIndex((c) => c.id === stop)
    const target = stop === 'stage' ? track.current : sections.current[i]
    if (!target) return
    const start = from ?? wrap.current?.querySelector(`nav a[href="#${stop}"] [data-mark]`)?.getBoundingClientRect()
    const header = document.querySelector('nav[aria-label="Chapters"]')?.getBoundingClientRect().bottom ?? HEADER_PX
    const y = target.getBoundingClientRect().top + window.scrollY - (stop === 'stage' ? header - 2 : header + (wide ? 0 : STRIP_PX))
    history.pushState(null, '', stop === 'stage' ? `#${CHAPTERS[INTRO]?.id ?? 'intro'}` : `#${stop}`)
    const land = () => {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      focusSoon(stop === 'stage' ? document.getElementById('intro-title') : target.querySelector<HTMLElement>('h2'))
    }
    if (!wide) {
      if (reduce) return land()
      window.clearTimeout(blinking.current)
      setBlink(true)
      blinking.current = window.setTimeout(() => {
        land()
        blinking.current = window.setTimeout(() => setBlink(false), 32)
      }, BLINK.out)
      return
    }
    land()
    const slotEl = marks.current[i]
    if (reduce || stop === 'stage' || !slotEl || !start || !start.width) return
    stopFlight.current?.()
    setFlying(stop)
    const map = mapBox.current?.getBoundingClientRect()
    stopFlight.current = flyMark(start, slotEl, () => setFlying(null), map && { x: map.left + map.width / 2, y: map.top + map.height / 2 })
  }, [])

  useEffect(() => {
    let frame = 0
    const seek = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const el = id ? document.getElementById(id) : null
      if (!el || !wrap.current?.contains(el)) return
      el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
      focusSoon(el.matches('h2, h3') ? el : el.querySelector<HTMLElement>('h2'))
    }
    const soon = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(seek)
    }
    let alive = true
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => alive && soon())
    window.addEventListener('popstate', soon)
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      window.removeEventListener('popstate', soon)
    }
  }, [])

  const reading = CHAINS[Math.max(0, Math.min(active, CHAINS.length - 1))]
  const sectionsList = <Sections active={active} flying={flying} clear={clear} sectionRef={sectionRef} markRef={markRef} onGo={go} />
  const together = fit ? FIT_CHAINS : undefined
  const hidden: CSSProperties = { visibility: start ? 'visible' : 'hidden' }
  const overlap = reduce ? undefined : `calc(${HEADER_PX}px - ${HERO_TAIL})`
  const trackHeight = `${BEAT_TOTAL * BEAT_SVH + 100}svh`

  if (!wide) {
    return (
      <div
        ref={wrap}
        className="relative"
        style={{ marginTop: overlap, opacity: blink ? 0 : 1, transition: reduce ? 'none' : `opacity ${blink ? BLINK.out : BLINK.in}ms ${blink ? 'ease-in' : 'ease-out'}` }}
      >
        <div ref={track} id={CHAPTERS[INTRO]?.id} data-chapter={INTRO} style={{ height: trackHeight, scrollMarginTop: below(HEADER_PX) }}>
          <IntroSaid />
          <div ref={frame} className="sticky flex flex-col px-4 pb-5 pt-2" style={{ top: HEADER_PX, height: `calc(100svh - ${HEADER_PX}px)`, ...hidden }}>
            <div ref={slot} className="grid min-h-0 flex-1 place-items-center">
              <motion.div ref={mapBox} style={{ width: narrowSize || undefined, ...(reduce ? {} : { scale: shrink, opacity: thin }), transformOrigin: '50% 0' }} className="w-full">
                <ChainMap current={current} start={start} follow={false} focus={focus} onGo={go} />
              </motion.div>
            </div>
            <StageText beat={beat} through={through} reduce={reduce} assembled={assembled} />
          </div>
        </div>
        <div ref={body} id={CHAPTERS[ACT]?.id} data-chapter={ACT} style={{ scrollMarginTop: below(HEADER_PX) }}>
          <ChainStrip current={current} together={together} shown={gone} onGo={go} />
          {sectionsList}
        </div>
      </div>
    )
  }

  const mapStyle: CSSProperties = {
    width: layout.size || undefined,
    height: layout.size || undefined,
    transformOrigin: '0 0',
    transform: staged ? `translate(${layout.dx}px, ${layout.dy}px) scale(${layout.large / (layout.size || 1)})` : 'translate(0px, 0px) scale(1)',
    transition: reduce ? 'none' : DOCK,
  }
  const show = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, transition: reduce ? 'none' : on ? ENTER : LEAVE })

  return (
    <>
    <div
      ref={wrap}
      className="relative mx-auto grid max-w-container-wide grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-16 px-12"
      style={{ marginTop: overlap }}
    >
      <div ref={track} id={CHAPTERS[INTRO]?.id} data-chapter={INTRO} className="col-start-2 row-start-1" style={{ height: trackHeight, scrollMarginTop: below(HEADER_PX) }}>
        <IntroSaid />
      </div>

      <aside
        ref={aside}
        inert={ended}
        className="sticky col-start-1 row-span-2 row-start-1 flex flex-col items-center justify-center self-start"
        style={{ top: HEADER_PX, height: `calc(100svh - ${HEADER_PX}px)`, ...hidden }}
      >
        <div ref={mapBox} className="relative z-10" style={mapStyle}>
          <ChainMap
            current={current}
            together={together}
            start={start}
            follow={docked}
            focus={focus}
            onGo={go}
            oversample={Math.max(1, layout.large / (layout.size || 1))}
            zoom={staged && layout.size ? layout.large / layout.size : 1}
          />
        </div>
        <div ref={dock} inert={!docked} className="grid w-full justify-items-center gap-2 text-center" style={{ marginTop: GAP, ...show(docked) }}>
          <p className={T.label}>{fit ? CHAIN_FIT.title : active < 0 ? CHAIN_YEAR.title : reading.name}</p>
        </div>
        <div ref={words} inert={docked} className="absolute z-20" style={{ left: layout.text.left, top: layout.text.top, width: layout.text.width, ...show(!docked) }}>
          <StageText beat={beat} through={through} reduce={reduce} assembled={assembled} />
        </div>
      </aside>

      <div
        ref={body}
        id={CHAPTERS[ACT]?.id}
        data-chapter={ACT}
        className="col-start-2 row-start-2 min-w-0"
        style={{ marginTop: `-${DOCK_LEAD_SVH}svh`, scrollMarginTop: below(HEADER_PX), pointerEvents: docked ? undefined : 'none', ...show(docked) }}
      >
        <Sections withFit={false} active={active} flying={flying} clear={clear} sectionRef={sectionRef} markRef={markRef} onGo={go} />
      </div>
    </div>

    <div className="mx-auto max-w-container-wide px-12" style={{ pointerEvents: docked ? undefined : 'none', ...show(docked) }}>
      <ChainFit clear={clear} onRef={sectionRef[CHAINS.length]} centred />
    </div>
    </>
  )
}
