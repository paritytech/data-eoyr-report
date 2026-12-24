import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { cubicBezier, motion, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import type { Chapter } from '../content'
import { CODE_EXCERPT, type CodeTokenKind } from '../data/codeExcerpt'
import { DARK_TONE, useSceneProgress, OpenerLockup, OpenerLockupStatic, type LockupTiming } from './scenes'

export const BLACKBOX = { flip: 0.705, header: [0.672, 0.705] as [number, number] }

const T = {
  lineOut: [0.1, 0.15] as [number, number],
  drain: [0.12, 0.38] as [number, number],
  focus: [0.2, 0.44] as [number, number],
  drift: [0.42, 0.7] as [number, number],
  credit: [0.32, 0.38, 0.595, 0.625],
  then: [0.34, 0.4, 0.612, 0.645],
  leak: [0.48, 0.585] as [number, number],
  light: [0.575, 0.63] as [number, number],
  ringOut: [0.575, 0.605] as [number, number],
  flood: [0.618, 0.7] as [number, number],
  hide: 0.71,
  lockup: { slide: [0.71, 0.87], halves: [0.71, 0.83], kicker: [0.8, 0.86], rule: [0.78, 0.92] } as LockupTiming,
  snaps: [0.03, 0.45, 0.95],
}

const RUN = 400
const HEADER = 56
const CAPTION_GAP = 50
const SIZE = 0.6
const GUTTER = 16
const MAX_SIZE = 760
const CAP = 28
const DRIFT_LINES = 14
const LINE_HEIGHT = 1.6
const OVERSHOOT = 1.02

const drainEase = cubicBezier(0.4, 0, 0.2, 1)
const floodEase = cubicBezier(0.5, 0, 0.8, 0.5)
const unit = (v: number, [a, b]: [number, number]) => Math.min(1, Math.max(0, (v - a) / (b - a)))

const WHITE = '#fafaf9'

const RING = 'inset 0 0 0 1px rgba(250, 250, 249, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
const RING_HOT = 'inset 0 0 0 1px rgba(255, 255, 255, 0.85)'
const RING_ON_WHITE = 'inset 0 0 0 1px rgba(28, 25, 23, 0.22)'
const LEAK_NEAR = '0 0 14px 1px rgba(255, 255, 255, 0.7), 0 0 44px 4px rgba(255, 255, 255, 0.28)'
const LEAK_FAR = '0 0 140px 24px rgba(250, 250, 249, 0.28)'
const FLOOD_CORE = 0.28
const FLOOD = `radial-gradient(closest-side, ${WHITE} ${FLOOD_CORE * 100}%, rgba(250, 250, 249, 0.82) 40%, rgba(250, 250, 249, 0.55) 53%, rgba(250, 250, 249, 0.28) 67%, rgba(250, 250, 249, 0.1) 82%, rgba(250, 250, 249, 0))`
const FLOOD_FROM = 0.62

const FADE_RIGHT = 'linear-gradient(to right, #000 86%, transparent)'
const FADE_ENDS = 'linear-gradient(to bottom, transparent, #000 14%, #000 84%, transparent)'

const CODE_TONES: Record<'light' | 'dark', CSSProperties> = {
  light: { '--k': '#d6d3d1', '--f': '#fafaf9', '--i': '#a8a29e', '--c': '#44403c' } as CSSProperties,
  dark: { '--k': '#44403c', '--f': '#0c0a09', '--i': '#78716c', '--c': '#c4c0bc' } as CSSProperties,
}

const KIND_CLASS: Record<CodeTokenKind, string> = {
  k: 'text-[color:var(--k)]',
  f: 'text-[color:var(--f)]',
  i: 'text-[color:var(--i)]',
  c: 'text-[color:var(--c)]',
  p: 'text-[color:var(--c)]',
}

const KIND_SOFT: Record<CodeTokenKind, string> = {
  k: 'text-transparent [text-shadow:0_0_var(--b)_var(--k),0_0_var(--b)_var(--k)]',
  f: 'text-transparent [text-shadow:0_0_var(--b)_var(--f),0_0_var(--b)_var(--f)]',
  i: 'text-transparent [text-shadow:0_0_var(--b)_var(--i),0_0_var(--b)_var(--i)]',
  c: 'text-transparent [text-shadow:0_0_var(--b)_var(--c),0_0_var(--b)_var(--c)]',
  p: 'text-transparent [text-shadow:0_0_var(--b)_var(--c),0_0_var(--b)_var(--c)]',
}

function CodeBlock({ tone, soft, opacity, stacked }: { tone: 'light' | 'dark'; soft?: number; opacity?: MotionValue<number>; stacked?: boolean }) {
  const kinds = soft ? KIND_SOFT : KIND_CLASS
  return (
    <motion.pre
      aria-hidden
      className={`-ml-[4ch] overflow-visible rounded-none border-0 bg-transparent p-4 text-left font-mono leading-[1.6] [font-variant-ligatures:none] [white-space:pre] ${
        stacked ? 'absolute left-0 top-0 will-change-[opacity]' : ''
      }`}
      style={{ ...(CODE_TONES[tone] as MotionStyle), ...(soft ? ({ '--b': `${soft}em` } as MotionStyle) : null), opacity }}
    >
      {CODE_EXCERPT.tokens.map((line, i) => (
        <span key={i}>
          {line.map(([kind, text], j) => (
            <span key={j} className={kinds[kind]}>
              {text}
            </span>
          ))}
          {'\n'}
        </span>
      ))}
    </motion.pre>
  )
}

function Credit({ className = '', style }: { className?: string; style?: MotionStyle }) {
  const file = CODE_EXCERPT.path.split('/').pop()
  return (
    <motion.p
      style={style}
      className={`flex justify-between gap-3 font-mono text-[10px] uppercase leading-[14px] tracking-widest text-[color:var(--eo-fg3)] ${className}`}
    >
      <span className="truncate">
        {CODE_EXCERPT.repo.split('/').pop()} / {file}
      </span>
      <span>{CODE_EXCERPT.license}</span>
    </motion.p>
  )
}

const CAPTION =
  'text-balance text-center font-serif text-[clamp(1.375rem,5.6vw,2.25rem)] leading-[1.2] tracking-tight text-[color:var(--eo-fg)]'
const CODE_SIZE = 'text-[length:clamp(11px,calc(var(--a)/38),16px)]'
const CAPTION_AT = `${CAPTION} top-[calc(var(--t)+var(--a)+50px)] [@media(max-height:520px)]:top-[calc(var(--t)+var(--a)+16px)] [@media(max-height:520px)]:max-w-none [@media(max-height:520px)]:text-[18px]`
const SQUARE_CSS = `min(100vw - ${2 * GUTTER}px, ${SIZE * 100}svh, ${MAX_SIZE}px)`
const STILL_CSS = `min(100vw - ${2 * GUTTER}px, 56svh, 480px)`

export function BlackBoxOpener({
  chapter,
  index,
  sectionRef,
}: {
  chapter: Chapter
  index: number
  sectionRef: RefObject<HTMLElement | null>
}) {
  const reduce = useReducedMotion()
  const { scrollYProgress: raw } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const p = useSceneProgress(raw)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const clipRef = useRef<HTMLDivElement | null>(null)
  const reach = useMotionValue(2)
  useLayoutEffect(() => {
    const stage = stageRef.current
    const clip = clipRef.current
    if (reduce || !stage || !clip) return
    const measure = () => {
      const W = stage.clientWidth
      const H = stage.clientHeight
      const Hl = clip.clientHeight
      if (!W || !H) return
      const caption = H <= 520 ? 40 : CAPTION_GAP + Math.min(36, Math.max(22, 0.056 * W)) * 1.2 * 2
      const fit = Math.min(W - 2 * GUTTER, SIZE * H, H - HEADER - caption - 24, MAX_SIZE)
      const a = Math.max(2, Math.floor(fit / 2) * 2)
      const top = Math.max(HEADER + 8, Math.round((H + HEADER) / 2 - (a + caption) / 2))
      const left = Math.round((W - a) / 2)
      stage.style.setProperty('--a', `${a}px`)
      stage.style.setProperty('--t', `${top}px`)
      stage.style.setProperty('--l', `${left}px`)
      const cy = top + a / 2
      reach.set((Math.hypot(W / 2, Math.max(cy, (Hl || H) - cy)) / a) * OVERSHOOT)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(stage)
    watch.observe(clip)
    return () => watch.disconnect()
  }, [reduce, reach])

  const [touch, setTouch] = useState(false)
  useEffect(() => {
    if (reduce || !window.matchMedia('(pointer: coarse)').matches) return
    setTouch(true)
    const root = document.documentElement
    const before = root.style.scrollSnapType
    root.style.scrollSnapType = 'y proximity'
    return () => {
      root.style.scrollSnapType = before
    }
  }, [reduce])

  const lineOpacity = useTransform(p, T.lineOut, [1, 0])
  const lineY = useTransform(p, T.lineOut, [0, -8])
  const fillY = useTransform(p, (v) => {
    const e = drainEase(unit(v, T.drain))
    return `calc(${(e * 100).toFixed(3)}% + ${(e * CAP).toFixed(2)}px)`
  })
  const frost = useTransform(p, (v) => drainEase(unit(v, T.focus)))
  const frostFar = useTransform(frost, [0, 0.55], [1, 0])
  const frostNear = useTransform(frost, [0, 0.55, 1], [0, 1, 0])
  const frostSharp = useTransform(frost, [0.5, 1], [0, 1])
  const veil = useTransform(frost, [0, 1], [1, 0])
  const drift = useTransform(p, T.drift, ['0em', `${-DRIFT_LINES * LINE_HEIGHT}em`])
  const creditOpacity = useTransform(p, T.credit, [0, 1, 1, 0])
  const thenOpacity = useTransform(p, T.then, [0, 1, 1, 0])
  const thenY = useTransform(p, T.then, [8, 0, 0, -8])
  const leak = useTransform(p, (v) => drainEase(unit(v, T.leak)))
  const lit = useTransform(p, (v) => drainEase(unit(v, T.light)))
  const paneY = useTransform(lit, (e) => `${(-100 * e).toFixed(3)}%`)
  const lightOut = useTransform(lit, (e) => `${(-100 * e).toFixed(3)}%`)
  const lightIn = useTransform(lit, (e) => `${(100 * e).toFixed(3)}%`)
  const darkOut = useTransform(lit, (e) => `${(100 * (1 - e)).toFixed(3)}%`)
  const darkIn = useTransform(lit, (e) => `${(-100 * (1 - e)).toFixed(3)}%`)
  const ringOut = useTransform(p, T.ringOut, [1, 0])
  const ringHot = useTransform([leak, ringOut] as MotionValue<number>[], ([l, r]: number[]) => l * r)
  const glowScale = useTransform(leak, [0, 1], [0.95, 1])
  const glowNear = useTransform([leak, lit] as MotionValue<number>[], ([l, e]: number[]) => 0.7 * l + 0.3 * e)
  const glowFar = useTransform([leak, lit] as MotionValue<number>[], ([l, e]: number[]) => 0.45 * l * l + 0.55 * e)
  const flood = useTransform(p, (v) => unit(v, T.flood))
  const floodScale = useTransform(
    [flood, reach] as MotionValue<number>[],
    ([f, r]: number[]) => FLOOD_FROM * Math.pow(r / FLOOD_CORE / FLOOD_FROM, floodEase(Math.min(1, f / 0.9))),
  )
  const floodOpacity = useTransform(flood, [0, 0.3], [0, 1])
  const wash = useTransform(flood, (f) => Math.pow(Math.max(0, (f - 0.45) / 0.55), 1.6))
  const visibility = useTransform(p, (v) => (v < T.hide ? 'visible' : 'hidden'))

  const { line, then } = chapter.prelude ?? { line: '', then: undefined }

  if (reduce) {
    return (
      <section ref={sectionRef} id={chapter.id} style={{ '--a': STILL_CSS } as CSSProperties}>
        <div
          data-tone="dark"
          className="grid justify-items-center gap-8 px-4 py-24"
          style={{ ...(DARK_TONE as CSSProperties), background: DARK_TONE['--eo-bg'], color: DARK_TONE['--eo-fg'] }}
        >
          <div className="h-[var(--a)] w-[var(--a)] bg-black" style={{ boxShadow: RING }} />
          {line && <p className={`max-w-[24ch] ${CAPTION}`}>{line}</p>}
        </div>
        <div className="grid justify-items-center px-4 pb-[calc(31svh+5rem)] pt-24 text-center md:pb-[calc(24svh+5rem)]">
          <div className="w-[var(--a)]">
            <div className="relative h-[var(--a)] overflow-hidden bg-[#fafaf9]" style={{ boxShadow: RING_ON_WHITE }}>
              <div className="absolute inset-0" style={{ maskImage: FADE_RIGHT, WebkitMaskImage: FADE_RIGHT }}>
                <div className={`absolute inset-0 ${CODE_SIZE}`} style={{ maskImage: FADE_ENDS, WebkitMaskImage: FADE_ENDS }}>
                  <CodeBlock tone="dark" />
                </div>
              </div>
            </div>
            <Credit className="mt-3" />
          </div>
          {then && <p className={`mb-32 mt-6 max-w-[24ch] ${CAPTION}`}>{then}</p>}
          <div className="grid justify-items-center gap-6">
            <OpenerLockupStatic chapter={chapter} index={index} />
            <div className="h-px w-40 bg-[color:var(--eo-fg)]" />
          </div>
        </div>
      </section>
    )
  }

  const SQUARE = 'absolute left-[var(--l)] top-[var(--t)] h-[var(--a)] w-[var(--a)]'

  return (
    <section ref={sectionRef} id={chapter.id} className="relative" style={{ height: `${RUN + 100}svh` }}>
      {touch &&
        T.snaps.map((s) => (
          <span key={s} aria-hidden className="pointer-events-none absolute left-0 h-px w-px snap-start snap-always" style={{ top: `${s * RUN}svh` }} />
        ))}
      <div
        ref={stageRef}
        className="sticky top-0 h-[100svh]"
        style={{ '--a': SQUARE_CSS, '--t': `calc((100svh + ${HEADER}px) / 2 - (var(--a) + ${CAPTION_GAP}px + clamp(22px, 5.6vw, 36px) * 2.4) / 2)`, '--l': 'calc(50% - var(--a) / 2)' } as CSSProperties}
      >
        <div ref={clipRef} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[100vh] overflow-hidden supports-[height:100lvh]:h-[100lvh]">
          <motion.div className={`${SQUARE} will-change-transform`} style={{ scale: glowScale, visibility }}>
            <motion.div className="absolute inset-[3px] will-change-[opacity]" style={{ opacity: glowFar, boxShadow: LEAK_FAR }} />
            <motion.div className="absolute inset-[3px] will-change-[opacity]" style={{ opacity: glowNear, boxShadow: LEAK_NEAR }} />
          </motion.div>
          <motion.div
            className="absolute left-[calc(var(--l)-var(--a)/2)] top-[calc(var(--t)-var(--a)/2)] h-[calc(var(--a)*2)] w-[calc(var(--a)*2)] will-change-transform"
            style={{ scale: floodScale, opacity: floodOpacity, visibility, background: FLOOD }}
          />

          <motion.div className={`${SQUARE} overflow-hidden`} style={{ visibility }}>
            <motion.div className="absolute inset-0 origin-bottom will-change-transform" style={{ background: WHITE, scaleY: lit }} />
            <motion.div className="absolute inset-0 bg-[#171717] will-change-transform" style={{ y: paneY }}>
              <motion.div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-white/[0.14] to-transparent will-change-[opacity]" style={{ opacity: leak }} />
            </motion.div>
            <div className="absolute inset-0" style={{ maskImage: FADE_RIGHT, WebkitMaskImage: FADE_RIGHT }}>
                <div className={`absolute inset-0 ${CODE_SIZE}`} style={{ maskImage: FADE_ENDS, WebkitMaskImage: FADE_ENDS }}>
                  <motion.div className="absolute inset-0 overflow-hidden" style={{ y: lightOut }}>
                    <motion.div className="absolute inset-0" style={{ y: lightIn }}>
                      <motion.div className="will-change-transform" style={{ y: drift }}>
                        <CodeBlock stacked tone="light" soft={0.62} opacity={frostFar} />
                        <CodeBlock stacked tone="light" soft={0.24} opacity={frostNear} />
                        <CodeBlock stacked tone="light" opacity={frostSharp} />
                      </motion.div>
                    </motion.div>
                  </motion.div>
                  <motion.div className="absolute inset-0 overflow-hidden" style={{ y: darkOut }}>
                    <motion.div className="absolute inset-0" style={{ y: darkIn }}>
                      <motion.div className="will-change-transform" style={{ y: drift }}>
                        <CodeBlock stacked tone="dark" />
                      </motion.div>
                    </motion.div>
                  </motion.div>
                </div>
            </div>
            <motion.div className="absolute inset-0 bg-white/[0.06] will-change-[opacity]" style={{ opacity: veil }} />
            <motion.div className="absolute inset-0 bg-black will-change-transform" style={{ y: fillY }}>
              <div className="absolute inset-x-0 bottom-full bg-gradient-to-t from-black to-transparent" style={{ height: CAP }} />
            </motion.div>
            <motion.div className="absolute inset-0" style={{ opacity: ringOut, boxShadow: RING }} />
            <motion.div className="absolute inset-0" style={{ opacity: ringHot, boxShadow: RING_HOT }} />
          </motion.div>

          <motion.div className="absolute inset-0 will-change-[opacity]" style={{ background: WHITE, opacity: wash, visibility }} />
        </div>

        <Credit
          style={{ opacity: creditOpacity }}
          className="absolute left-[var(--l)] top-[calc(var(--t)+var(--a)+12px)] w-[var(--a)] [@media(max-height:520px)]:hidden"
        />
        {line && (
          <motion.p style={{ opacity: lineOpacity, y: lineY }} className={`absolute inset-x-4 mx-auto max-w-[24ch] ${CAPTION_AT}`}>
            {line}
          </motion.p>
        )}
        {then && (
          <motion.p style={{ opacity: thenOpacity, y: thenY }} className={`absolute inset-x-4 mx-auto max-w-[24ch] ${CAPTION_AT}`}>
            {then}
          </motion.p>
        )}

        <div className="absolute inset-0 grid place-items-center overflow-hidden px-4 text-center">
          <OpenerLockup chapter={chapter} index={index} p={p} at={T.lockup} />
        </div>
      </div>
    </section>
  )
}
