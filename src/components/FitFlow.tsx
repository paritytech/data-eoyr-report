import { motion, useReducedMotion } from 'framer-motion'
import { T, useWidth } from './charts'
import { ChainMark } from './ChainMap'
import type { ChainId } from '../content'

export type FitStep = { what: string; where: string; text: string; chain: ChainId }

const OUT = [0.16, 1, 0.3, 1] as const

export function FitFlow({ steps }: { steps: readonly FitStep[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const reduce = !!useReducedMotion()
  const narrow = width > 0 && width < 640
  const cols = narrow ? 1 : 2
  const from = (k: number) => (narrow ? { x: 0, y: 24 } : { x: k % 2 === 0 ? -28 : 28, y: k < 2 ? -24 : 24 })

  return (
    <div ref={ref} className="mx-auto w-full max-w-[920px]">
      <motion.ol
        role="list"
        className="relative grid overflow-hidden rounded-[24px]"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, boxShadow: 'inset 0 0 0 1px var(--eo-line-strong)' }}
        initial={reduce ? false : 'apart'}
        whileInView="together"
        viewport={{ once: true, amount: 0.35 }}
      >
        {!narrow && (
          <>
            <motion.span aria-hidden className="absolute inset-y-0 left-1/2 w-px origin-top bg-[color:var(--eo-line-strong)]" variants={{ apart: { scaleY: 0 }, together: { scaleY: 1, transition: { duration: 0.7, ease: OUT, delay: 0.75 } } }} />
            <motion.span aria-hidden className="absolute inset-x-0 top-1/2 h-px origin-left bg-[color:var(--eo-line-strong)]" variants={{ apart: { scaleX: 0 }, together: { scaleX: 1, transition: { duration: 0.7, ease: OUT, delay: 0.85 } } }} />
          </>
        )}
        {steps.map((s, k) => (
          <motion.li
            key={s.what}
            className={`relative grid content-start gap-4 p-7 md:p-10 ${narrow && k > 0 ? 'border-t border-[color:var(--eo-line-strong)]' : ''}`}
            variants={{
              apart: { opacity: 0, ...from(k) },
              together: { opacity: 1, x: 0, y: 0, transition: { duration: 0.9, ease: OUT, delay: 0.05 * k } },
            }}
          >
            <div className="flex items-center gap-4">
              <span aria-hidden className="relative block shrink-0 rounded-full" style={{ width: 40, height: 40, boxShadow: `0 0 28px 2px color-mix(in srgb, var(--eo-chain-${s.chain}) 35%, transparent)` }}>
                <ChainMark id={s.chain} size={40} />
              </span>
              <div className="grid gap-1">
                <h3 className="font-serif text-[22px] leading-none tracking-tight text-[color:var(--eo-fg)] md:text-[26px]">{s.what}</h3>
                <span className={`${T.micro} flex items-center gap-2`}>
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--eo-chain-${s.chain})` }} />
                  {s.where}
                </span>
              </div>
            </div>
            <p className="max-w-[36ch] text-pretty text-[15px] leading-[1.55] text-[color:var(--eo-fg2)] md:text-[17px]">{s.text}</p>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  )
}
