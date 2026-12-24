import { memo, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { ChainId } from '../content'
import { CHAIN_NOW_DATE } from '../data/chainNow'
import type { ChainNowValues } from '../live/chainReads'
import { useChainNow, type NowState } from '../live/useChainNow'
import { fmt } from './charts'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const NB = '\u00a0'
const timeOf = (ms: number) => new Date(ms).toISOString().slice(11, 16)

const SNAPSHOT_DAY = `${Number(CHAIN_NOW_DATE.slice(8, 10))}${NB}${MONTHS[Number(CHAIN_NOW_DATE.slice(5, 7)) - 1]}`

type Part = string | { n: number; show: (n: number) => string } | { strong: string }
const num = (n: number, show: (n: number) => string = fmt.int): Part => ({ n, show })
const strong = (text: string): Part => ({ strong: text })
const say = (n: number): Part => (n >= 1 && n <= 9 ? strong(WORDS[n]) : num(n))
const text = (p: Part) => (typeof p === 'string' ? p : 'strong' in p ? p.strong : p.show(p.n))

const ETHEREUM_USUAL_MINUTES = [12, 20] as const

const SENTENCE: { [C in ChainId]: (v: ChainNowValues[C], at: number, now: boolean) => Part[] } = {
  relay: (v, _at, now) => [num(v.coresHeld), ' of its ', strong(fmt.int(v.cores)), ` cores ${now ? 'are' : 'were'} at work for${NB}`, num(v.chainsHolding), `${NB}chains.`],
  hub: (v, _at, now) => [
    num(Math.round(v.staked / 1e5), (n) => `${(n / 10).toFixed(1)}${NB}million`),
    `${NB}DOT ${now ? 'backs' : 'backed'} the validators and `,
    num(v.referenda),
    now ? ' referenda have been submitted so far.' : ' referenda had been submitted.',
  ],
  coretime: (v, _at, now) => {
    const price = strong(`${Number.isInteger(v.price) ? v.price : v.price.toFixed(2)}${NB}DOT`)
    return [
      ...(v.phase === 'renewals'
        ? [
            `the next sale ${now ? 'has' : 'had'} not opened yet and chains that already ${now ? 'hold' : 'held'} a core ${now ? 'are' : 'were'} renewing it. Of its ${fmt.int(v.coresOffered)} cores, `,
            v.coresSold === 0 ? 'none' : say(v.coresSold),
            ` ${now ? 'have' : 'had'} been renewed.`,
          ]
        : [
            ...(v.phase === 'open'
              ? [`a core ${now ? 'costs' : 'cost'} `, price, ` for 28${NB}days. `]
              : [`the price of a core for 28${NB}days ${now ? 'is' : 'was'} falling towards `, price, '. ']),
            `Of the ${fmt.int(v.coresOffered)} cores in ${now ? 'the current' : 'that'} sale, `,
            v.coresSold === 0 ? 'none' : say(v.coresSold),
            ` ${now ? 'have' : 'had'} been renewed or bought.`,
          ]),
    ]
  },
  bridge: (v, at, now) => {
    const minutes = Math.max(0, Math.round((at - v.ethereumAt) / 60_000))
    const [has, is] = now ? ['has', 'is'] : ['had', 'was']
    return [
      `the newest Ethereum block Bridge Hub ${has} verified ${is} `,
      minutes === 0 ? 'less than a minute' : say(minutes),
      minutes === 0 ? ' old' : `${NB}minute${minutes === 1 ? '' : 's'} old`,
      minutes >= ETHEREUM_USUAL_MINUTES[0] && minutes <= ETHEREUM_USUAL_MINUTES[1] ? ', about as long as Ethereum takes to finalise one.' : '.',
    ]
  },
  collectives: (v, _at, now) => [
    `the Fellowship ${now ? 'is' : 'was'} voting on `,
    ...(v.deciding === 0 ? ['no referenda'] : [say(v.deciding), v.deciding === 1 ? ' referendum' : ' referenda']),
    ` and ${now ? 'has' : 'had'} `,
    num(v.members),
    `${NB}members, candidates included.`,
  ],
  people: (v, _at, now) => [
    `the People chain ${now ? 'has' : 'had'} `,
    ...(v.registrars === 1 ? [say(1), ' registrar, who checks'] : [say(v.registrars), ' registrars, who check']),
    ' the identities that accounts publish.',
  ],
  bulletin: (v, _at, now) => [
    `a file stored on the Bulletin chain ${now ? 'is' : 'was'} kept for `,
    num(Math.round(v.retentionBlocks / 14_400), (n) => `${fmt.int(n)}${NB}day${n === 1 ? '' : 's'}`),
    ' unless it is renewed.',
  ],
}

function Dot({ state, title, className = '' }: { state: NowState; title?: string; className?: string }) {
  const look =
    state === 'read'
      ? 'bg-[color:var(--eo-data)]'
      : state === 'snapshot' || state === 'waiting'
        ? 'shadow-[inset_0_0_0_1.5px_var(--eo-data)]'
        : 'bg-[color:var(--eo-data)] motion-safe:animate-pulse'
  return <span aria-hidden title={title} className={`inline-block h-[7px] w-[7px] shrink-0 rounded-full ${look} ${className}`} />
}

function useCountTo(to: number, run: boolean) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(to)
  useLayoutEffect(() => {
    if (!run || reduce) return setN(to)
    const from = Math.min(to, Math.max(10 ** (String(to).length - 1), Math.round(to * 0.6)))
    const began = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / COUNT_MS)
      setN(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    setN(from)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [to, run, reduce])
  return n
}
const COUNT_MS = 900

const NUMBER = 'font-medium tabular-nums text-[color:var(--eo-fg)]'
const HEAD_DOT = 'relative -top-px mr-2.5 align-middle'

function Count({ to, run, show }: { to: number; run: boolean; show: (n: number) => string }) {
  return <span className={NUMBER}>{show(useCountTo(to, run))}</span>
}

export const ChainNow = memo(function ChainNow({ id }: { id: ChainId }) {
  const ref = useRef<HTMLParagraphElement | null>(null)
  const { state, reading } = useChainNow(id, ref)
  const read = state === 'read'
  const settled = read || state === 'snapshot'
  const parts = (SENTENCE[id] as (v: ChainNowValues[ChainId], at: number, now: boolean) => Part[])(reading.values, reading.at, read)
  const opens = read ? 'Right now' : `On ${SNAPSHOT_DAY}`
  const fade = 'transition-opacity duration-500 ease-out motion-reduce:transition-none [grid-area:1/1]'
  return (
    <p ref={ref} aria-busy={!settled} className="grid max-w-[34ch] text-pretty text-[17px] leading-[1.45] text-[color:var(--eo-fg2)] lg:max-w-[56ch] lg:text-[clamp(17px,1.32vw,19px)]">
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {settled ? `${opens}, ${parts.map(text).join('')}` : 'Reading the chain…'}
      </span>
      <span aria-hidden className={`${fade} ${settled ? '' : 'opacity-0'}`}>
        <Dot state={state} title={`Block ${fmt.int(reading.block)}${read ? `, ${timeOf(reading.at)} UTC` : ''}`} className={HEAD_DOT} />
        {opens},{' '}
        {parts.map((p, i) =>
          typeof p === 'string' ? (
            p
          ) : 'strong' in p ? (
            <span key={i} className={NUMBER}>
              {p.strong}
            </span>
          ) : (
            <Count key={i} to={p.n} run={read} show={p.show} />
          ),
        )}
      </span>
      <span aria-hidden className={`${fade} ${settled ? 'opacity-0' : ''}`}>
        <Dot state="reading" className={HEAD_DOT} />
        Reading the chain…
      </span>
    </p>
  )
})
