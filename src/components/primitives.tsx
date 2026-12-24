import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'framer-motion'
import { FRAMING_LABEL, type Framing, type Stat } from '../content'
import { useLiveDotUsd } from '../live/dotusd'

export const EASE = [0.16, 1, 0.3, 1] as const

function linkify(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g
  let last = 0
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0
    out.push(<Fragment key={`${key}t${at}`}>{text.slice(last, at)}</Fragment>)
    out.push(
      <a
        key={`${key}a${at}`}
        href={m[2]}
        target="_blank"
        rel="noreferrer noopener"
        className="text-inherit underline decoration-[color:var(--eo-fg3)] decoration-1 underline-offset-[0.18em] transition-colors hover:decoration-[color:var(--eo-fg)] focus-visible:decoration-[color:var(--eo-fg)]"
      >
        {m[1]}
      </a>,
    )
    last = at + m[0].length
  }
  out.push(<Fragment key={`${key}end`}>{text.slice(last)}</Fragment>)
  return out
}

export function rich(text: string): ReactNode {
  return text.split('**').map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-medium text-[color:var(--eo-fg)]">
        {linkify(part, `b${i}`)}
      </strong>
    ) : (
      <Fragment key={i}>{linkify(part, `p${i}`)}</Fragment>
    ),
  )
}

export function Reveal({
  children,
  delay = 0,
  className,
  y = 28,
}: {
  children: ReactNode
  delay?: number
  className?: string
  y?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

export function WordsReveal({ text, delay = 0, stagger = 0.07, className, style }: { text: string; delay?: number; stagger?: number; className?: string; style?: CSSProperties }) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  return (
    <motion.span
      className={className}
      style={style}
      aria-label={text}
      initial={reduce ? false : 'hidden'}
      whileInView="shown"
      viewport={{ once: true, amount: 0.9, margin: '0px 0px -12% 0px' }}
    >
      {words.map((w, i) => (
        <Fragment key={i}>
          <motion.span
            aria-hidden
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: '0.35em', filter: 'blur(10px)' },
              shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.9, ease: EASE, delay: delay + i * stagger } },
            }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </motion.span>
  )
}

export function FramingTag({ framing }: { framing: Framing }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--eo-line)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-widest text-[color:var(--eo-fg3)]">
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background:
            framing === 'mainnet'
              ? 'var(--eo-fg)'
              : framing === 'design'
                ? 'transparent'
                : 'var(--eo-fg3)',
          border: framing === 'design' ? '1px solid var(--eo-fg3)' : undefined,
        }}
      />
      {FRAMING_LABEL[framing]}
    </span>
  )
}

function Counter({ stat }: { stat: Stat }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const mv = useMotionValue(0)
  const decimals = stat.decimals ?? 0
  const format = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  const [display, setDisplay] = useState(() => (stat.value == null ? '---' : format(reduce ? stat.value : 0)))

  useEffect(() => {
    if (stat.value == null || !inView) return
    if (reduce) {
      mv.set(stat.value)
      return
    }
    const controls = animate(mv, stat.value, { duration: 1.8, ease: EASE })
    return controls.stop
  }, [inView, reduce, stat.value, mv])

  useMotionValueEvent(mv, 'change', (v) => setDisplay(format(v)))

  return (
    <span ref={ref} className="tabular-nums">
      {stat.value != null && stat.prefix}
      {display}
      {stat.value != null && stat.suffix}
    </span>
  )
}

export function StatBlock({ stat, delay = 0, inDive = false }: { stat: Stat; delay?: number; inDive?: boolean }) {
  if (stat.live === 'dotusd-circulation') return <LiveDotUsdStat stat={stat} delay={delay} inDive={inDive} />
  return <StatView stat={stat} delay={delay} inDive={inDive} />
}

function StatView({ stat, delay, note, inDive = false }: { stat: Stat; delay: number; note?: ReactNode; inDive?: boolean }) {
  if (inDive)
    return (
      <div className="grid gap-2.5">
        <span className="font-serif text-[clamp(2.75rem,7vw,4rem)] leading-none tracking-tight text-[color:var(--eo-fg)]">
          <Counter stat={stat} />
        </span>
        <span className="text-[14px] leading-[1.5] text-[color:var(--eo-fg2)]">{stat.label}</span>
        {note}
      </div>
    )
  return (
    <Reveal delay={delay} className="flex flex-col gap-3 border-t border-[color:var(--eo-line)] pt-5">
      <span className="font-serif text-[clamp(3rem,7vw,5.5rem)] leading-none tracking-tight text-[color:var(--eo-fg)]">
        <Counter stat={stat} />
      </span>
      <span className="max-w-[28ch] text-body-sm text-[color:var(--eo-fg2)]">{stat.label}</span>
      <span className="flex flex-wrap items-center gap-2">
        <FramingTag framing={stat.framing} />
        {note}
      </span>
    </Reveal>
  )
}

function LiveDotUsdStat({ stat, delay, inDive = false }: { stat: Stat; delay: number; inDive?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const near = useInView(ref, { once: true, margin: '300px 0px' })
  const { reading, failed } = useLiveDotUsd(near)
  const shown: Stat = reading
    ? { ...stat, value: reading.circulation, label: stat.liveLabel ?? stat.label }
    : stat
  const time = reading?.at.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
  const note = (
    <span className={inDive ? 'inline-flex items-center gap-1.5 text-[12px] tabular-nums text-[color:var(--eo-fg3)]' : 'inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-widest text-[color:var(--eo-fg3)]'}>
      {reading ? (
        <>
          <span className="relative flex h-1.5 w-1.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--eo-fg)] opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[color:var(--eo-fg)]" />
          </span>
          <span title={`Read from ${reading.provider}'s node`}>
            Live · block {reading.block.toLocaleString('en-US')} · {time}
          </span>
        </>
      ) : failed ? (
        'Live read unavailable · snapshot'
      ) : near ? (
        'Reading the network…'
      ) : null}
    </span>
  )
  return (
    <div ref={ref} aria-live="polite">
      <StatView stat={shown} delay={delay} note={note} inDive={inDive} />
    </div>
  )
}

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}
