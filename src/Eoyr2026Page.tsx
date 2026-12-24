import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, type MotionStyle } from 'framer-motion'
import { CHAPTERS, type Chapter } from './content'
import { PolkadotMark } from './components/PolkadotMark'
import { BLACKBOX, BlackBoxOpener } from './components/BlackBox'
import {
  ChapterOpener,
  ClosingReveal,
  HeroOpening,
  LightSection,
  useToneFlip,
} from './components/scenes'
import { NetworkSection } from './components/network'
import { Chains } from './components/Chains'

export default function Eoyr2026Page() {
  const active = useActiveChapter()
  const lightRef = useRef<HTMLDivElement | null>(null)
  const boxRef = useRef<HTMLElement | null>(null)
  const tone = useToneFlip(lightRef, { ref: boxRef, ...BLACKBOX })

  useEffect(() => {
    const prev = document.title
    document.title = 'Polkadot 2026 · End of year report'
    return () => {
      document.title = prev
    }
  }, [])

  const reduce = Boolean(useReducedMotion())
  const [landed, setLanded] = useState(false)

  const [, ...rest] = CHAPTERS
  const closing = rest[rest.length - 1]
  const middle = rest.slice(0, -1)
  const openSource = middle.find((c) => c.id === 'open')
  const chains = middle.find((c) => c.id === 'chains')

  return (
    <motion.div
      className="min-h-[100svh] bg-[color:var(--eo-bg)] font-sans text-[color:var(--eo-fg)] antialiased [overflow-x:clip]"
      style={tone.page}
    >
      <ReportHeader active={active} tone={tone.header} />

      <HeroOpening onLanded={setLanded} />
      {chains && <Chains start={reduce || landed} />}

      {middle
        .filter((c) => c !== openSource && c !== chains)
        .map((c) => {
          const index = CHAPTERS.indexOf(c)
          return (
            <div key={c.id} data-chapter={index}>
              <ChapterOpener chapter={c} index={index} />
              <ChapterBody chapter={c} />
            </div>
          )
        })}

      {openSource && (
        <LightSection>
          <div ref={lightRef} data-chapter={CHAPTERS.indexOf(openSource)}>
            <BlackBoxOpener chapter={openSource} index={CHAPTERS.indexOf(openSource)} sectionRef={boxRef} />
            <ChapterBody chapter={openSource} />
            <div className="h-[20svh]" />
          </div>
        </LightSection>
      )}

      <ClosingReveal chapter={closing} index={CHAPTERS.indexOf(closing)} />

      <ReportFooter />
    </motion.div>
  )
}

function ReportHeader({ active, tone }: { active: number; tone: MotionStyle | CSSProperties }) {
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  const links = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const strip = links.current
    const link = active >= 0 ? (strip?.children[active] as HTMLElement | undefined) : undefined
    if (!strip || !link || strip.scrollWidth <= strip.clientWidth) return
    const left = link.offsetLeft - strip.clientWidth / 2 + link.offsetWidth / 2
    strip.scrollTo({ left, behavior: 'smooth' })
  }, [active])

  return (
    <motion.nav
      aria-label="Chapters"
      className="fixed inset-x-0 top-0 z-50 border-b border-[color:var(--eo-line)] bg-[color:color-mix(in_srgb,var(--eo-bg)_72%,transparent)] text-[color:var(--eo-fg)] backdrop-blur-xl"
      style={{ ...tone, paddingTop: 'env(safe-area-inset-top, 0px)' } as MotionStyle}
    >
      <div className="mx-auto flex h-14 max-w-container-wide items-center gap-4 px-4 md:px-8">
        <div className="flex shrink-0 items-center gap-2 text-[color:var(--eo-fg)]">
          <PolkadotMark className="h-6 w-6" />
          <span className="hidden font-serif text-xl leading-none sm:inline">Dotlake</span>
        </div>
        <span aria-hidden className="h-5 w-px shrink-0 bg-[color:var(--eo-line-strong)]" />
        <a href="#top" className="shrink-0 font-serif text-[1.25rem] leading-none tracking-tight">
          2026 <span className="font-mono text-[10px] uppercase tracking-widest text-[color:var(--eo-fg3)]">Report</span>
        </a>
        <div
          ref={links}
          className="relative -mr-4 ml-auto flex min-w-0 gap-0.5 overflow-x-auto pr-8 [mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)] [scrollbar-width:none] md:mr-0 md:pr-0 md:[mask-image:none]"
        >
          {CHAPTERS.map((c, i) => c.nav && (
            <a
              key={c.id}
              href={`#${c.id}`}
              aria-current={active === i ? 'true' : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] transition-colors duration-300 ${
                active === i
                  ? 'bg-[color:var(--eo-fg)] text-[color:var(--eo-bg)]'
                  : 'text-[color:var(--eo-fg3)] hover:text-[color:var(--eo-fg)]'
              }`}
            >
              {c.nav}
            </a>
          ))}
        </div>
      </div>
      <motion.div style={{ scaleX: progress }} className="h-px origin-left bg-[color:var(--eo-fg)]" />
    </motion.nav>
  )
}

function useActiveChapter() {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'))
    const visible = new Map<Element, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target, e.isIntersecting)
        const on = [...visible].filter(([, v]) => v).map(([el]) => Number((el as HTMLElement).dataset.chapter))
        if (on.length) setActive(Math.max(...on))
        else if (sections[0] && sections[0].getBoundingClientRect().top > window.innerHeight / 2) setActive(-1)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const s of sections) io.observe(s)
    return () => io.disconnect()
  }, [])
  return active
}

function ChapterBody({ chapter }: { chapter: Chapter }) {
  return <NetworkSection chapter={chapter} />
}

function ReportFooter() {
  return (
    <footer className="border-t border-[color:var(--eo-line)]">
      <div className="mx-auto grid max-w-container-standard gap-6 px-4 py-16 md:px-12">
        <div className="grid content-start gap-2 md:justify-items-end">
          <p className="font-mono text-label uppercase tracking-widest text-[color:var(--eo-fg3)]">Parity Data · 2026</p>
        </div>
      </div>
    </footer>
  )
}
