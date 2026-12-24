import { memo, type CSSProperties, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CHAIN_COPY, CHAIN_FIT, type ChainChange, type ChainCopy, type ChainId } from '../content'
import { Bars, ChartFrame, Columns, SOURCE_LINK, T, fmt } from './charts'
import { CoreDots } from './pictures'
import { PersonhoodPicture } from './Blocks'
import { below } from './ChainMap'
import { ChainNow } from './ChainNow'
import { BridgeScene } from './BridgeScene'
import { BulletinScene } from './BulletinScene'
import { FitFlow } from './FitFlow'
import { ReferendaByMonth, RelayBlockProduction, StakedOfAll } from './network'
import { DOT_SUPPLY_MONTH_ENDS } from '../data/dotSupply'
import { EASE, Reveal, WordsReveal, rich } from './primitives'
import {
  COMPARED,
  HUB_TOTALS,
  REFERENDA,
  STAKED_MONTH_ENDS,
  VALIDATED_DAILY_AVERAGE,
} from '../data/network2026'
import { SNOWBRIDGE_MESSAGES } from '../data/bridge2026'
import { CORETIME_COMPARED, CORETIME_SALES } from '../data/coretime2026'
import { CHAIN_CUTOFF_COUNTED, CHAIN_CUTOFF_DATE } from '../data/chainCutoff'
import { HUB_BLOCK_TIME, HUB_CONTRACTS_STATE } from '../data/hub2026'
import { RELATED_REPOS } from '../data/parityOpenSource'

const [was, now] = [0, 1] as const
const SIZE = {
  line: 'clamp(1.3rem, 1.8vw, 1.625rem)',
  heading: 'clamp(1.5rem, 1.8vw, 1.625rem)',
  secondary: 'clamp(1.125rem, 1.45vw, 1.375rem)',
  title: 'clamp(2.25rem, 4vw, 3.5rem)',
}

const SOURCE = 'data.parity.io, 1 January to 30 November 2026'
const CUTOFF_DAY = new Date(`${CHAIN_CUTOFF_DATE}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const HUB_STATE = 'Polkadot Hub chain state, 1 January to 30 November 2026'
const DOCS = 'Polkadot developer documentation (developers.polkadot.com) and Polkadot OpenGov referenda'

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const unbroken = (s: string) =>
  s.replace(new RegExp(`(\\d) (${MONTHS})`, 'g'), '$1\u00a0$2').replace(/(\d) (million|DOT|days|seconds|minutes|blocks)/g, '$1\u00a0$2')

export const LANDING = 'outline-none focus:outline-none focus-visible:outline-none focus:shadow-none focus-visible:shadow-none'

const UNRULED = '[&>section]:border-t-0 [&>section]:pt-0'

const FOCUS = 'rounded-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--eo-fg)]'

interface Figure {
  value: string
  label: string
  beside?: string
  source?: { href: string; label: string }
}

const runtimes = RELATED_REPOS.find((r) => r.repo === 'polkadot-fellows/runtimes')
const sales = CORETIME_COMPARED.coretime_sales[now]

const FIGURES: Record<ChainId, { items: readonly Figure[] }> = {
  relay: {
    items: [
      {
        value: `${COMPARED.slots[now].toFixed(1)}%`,
        label: 'Time the relay chain kept its six\u2060-\u2060second heartbeat in 2026',
        beside: `${COMPARED.slots[was].toFixed(1)}% in 2025`,
      },
      {
        value: fmt.int(VALIDATED_DAILY_AVERAGE),
        label: 'blocks from other chains validated per day, on average in 2026',
      },
    ],
  },
  hub: {
    items: [
      {
        value: `${HUB_BLOCK_TIME.since.toFixed(1)}\u00a0s`,
        label: 'Average time between Polkadot Hub blocks, from 28\u00a0January',
        beside: `${HUB_BLOCK_TIME.before.toFixed(1)} s before`,
      },
      {
        value: `${((HUB_TOTALS.transactions + HUB_TOTALS.sweep) / 1e6).toFixed(1)}M`,
        label: 'transactions on Polkadot Hub in 2026',
      },
      {
        value: `${HUB_TOTALS.messageShare.toFixed(1)}%`,
        label: 'of all cross-chain messages in 2026 were sent to or from Polkadot Hub',
        beside: `${fmt.int(COMPARED.xcm[now])} messages in all, against ${fmt.int(COMPARED.xcm[was])} in 2025`,
      },
    ],
  },
  coretime: {
    items: [
      {
        value: fmt.int(CORETIME_COMPARED.renewals[now] + CORETIME_COMPARED.purchases[now]),
        label: `Cores renewed and bought in the ${sales} sales of 2026`,
        beside: `${fmt.int(CORETIME_COMPARED.renewals[was] + CORETIME_COMPARED.purchases[was])} in 2025`,
      },
    ],
  },
  bridge: {
    items: [
      {
        value: fmt.int(SNOWBRIDGE_MESSAGES.toEthereum + SNOWBRIDGE_MESSAGES.fromEthereum),
        label: 'Messages between Polkadot and Ethereum in 2026',
      },
      {
        value: '2',
        label: 'upgrades of the bridge’s contract on Ethereum in 2026, each enacted by referendum',
        beside: '10 April and 9 November',
      },
      {
        value: '12',
        label: 'months of maintenance and operation funded',
        beside: 'Referendum 1881, to April 2027',
      },
    ],
  },
  collectives: {
    items: [
      {
        value: fmt.int(runtimes?.releases ?? 0),
        label: 'Runtime releases published by the Fellowship in 2026',
      },
      {
        value: fmt.int(runtimes?.authors ?? 0),
        label: 'people contributed to the runtimes’ repository in 2026',
      },
      {
        value: '35',
        label: 'fast-tracked referenda executed in 2026',
      },
    ],
  },
  people: {
    items: [
      {
        value: fmt.int(CHAIN_CUTOFF_COUNTED.people.identities),
        label: `Identities on the People chain on ${CUTOFF_DAY}`,
      },
    ],
  },
  bulletin: {
    items: [
      {
        value: '1.9\u00a0TB',
        label: 'The most new data the Bulletin chain can take in over two weeks',
        beside: 'Up to 9\u00a0MiB a block. Data renewed to keep it longer has a separate limit.',
        source: { href: 'https://github.com/paritytech/polkadot-bulletin-chain/blob/main/docs/authorizations.md', label: 'Bulletin chain documentation' },
      },
    ],
  },
}

function ChainFigures({ items }: { items: readonly Figure[] }) {
  const [lead, ...rest] = items
  return (
    <div className="grid gap-10">
      <div className="grid justify-items-start">
        <p className="whitespace-nowrap font-serif text-[2.5rem] leading-[0.9] tracking-[-0.01em] tabular-nums text-[color:var(--eo-fg)] lg:text-[clamp(2.5rem,3.75vw,3.5rem)]">{lead.value}</p>
        <p className="mt-3 max-w-[32ch] text-balance text-[17px] leading-[1.4] text-[color:var(--eo-fg)] lg:mt-4 lg:max-w-[40ch] lg:text-[clamp(17px,1.32vw,19px)] xl:max-w-none">{lead.label}</p>
        {lead.beside && <p className="mt-2 max-w-[44ch] text-pretty text-[13px] leading-[1.4] tabular-nums text-[color:var(--eo-fg3)]">{lead.beside}</p>}
        {lead.source && (
          <p className="mt-2">
            <SourceLink href={lead.source.href}>{lead.source.label}</SourceLink>
          </p>
        )}
      </div>
      {rest.length ? (
        <ul role="list" className="grid max-w-[36rem] grid-cols-[max-content_minmax(0,1fr)] gap-x-5 gap-y-5">
          {rest.map((f) => (
            <li key={f.label} className="col-span-2 grid grid-cols-subgrid items-baseline">
              <span className="justify-self-end whitespace-nowrap font-serif leading-none tracking-tight tabular-nums text-[color:var(--eo-fg)]" style={{ fontSize: SIZE.secondary }}>
                {f.value}
              </span>
              <span className="grid justify-items-start gap-0.5 text-pretty text-[15px] leading-[1.45] text-[color:var(--eo-fg2)]">
                <span>{f.label}</span>
                {f.beside && <span className="text-[13px] leading-[1.4] tabular-nums text-[color:var(--eo-fg3)]">{f.beside}</span>}
                {f.source && <SourceLink href={f.source.href}>{f.source.label}</SourceLink>}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

const RANK_DECISIONS = [
  { label: 'Retention', value: 103 },
  { label: 'Fast promotion', value: 17 },
  { label: 'Promotion', value: 13 },
] as const

const CHART: Record<Exclude<ChainId, 'hub'>, () => ReactNode> = {
  relay: () => <RelayBlockProduction />,
  coretime: () => (
    <ChartFrame finding="Coretime sales in 2026" note="Most cores in each sale were renewed by chains that already held one. One dot is one core." source="the Coretime chain’s sale records, sales opened 1 January to 30 November 2026">
      <CoreDots sales={CORETIME_SALES} />
    </ChartFrame>
  ),
  bridge: () => (
    <ChartFrame
      finding=""
      source="docs.snowbridge.network and developers.polkadot.com"
    >
      <BridgeScene />
    </ChartFrame>
  ),
  collectives: () => (
    <ChartFrame finding="Rank decisions executed by the Fellowship in 2026" note="Referenda on the Fellowship’s rank tracks." source="collectives.subsquare.io, 1 January to 30 November 2026">
      <div role="img" aria-label={`Rank decisions executed by the Fellowship in 2026: ${RANK_DECISIONS.map((r) => `${r.label.toLowerCase()} ${r.value}`).join(', ')}.`}>
        <div aria-hidden>
          <Bars rows={RANK_DECISIONS} />
        </div>
      </div>
    </ChartFrame>
  ),
  people: () => (
    <ChartFrame finding="How proof of personhood works" source={DOCS}>
      <PersonhoodPicture />
      <p className={T.caption}>The design of full personhood, which was not enabled on Polkadot at the end of November.</p>
    </ChartFrame>
  ),
  bulletin: () => (
    <ChartFrame
      finding=""
      source={
        <>
          <a className={SOURCE_LINK} href="https://github.com/paritytech/polkadot-bulletin-chain" target="_blank" rel="noreferrer">
            Bulletin chain documentation
          </a>{' '}
          and{' '}
          <a className={SOURCE_LINK} href="https://developers.polkadot.com/reference/apps/infrastructure/bulletin-chain/" target="_blank" rel="noreferrer">
            developers.polkadot.com
          </a>
        </>
      }
    >
      <BulletinScene />
    </ChartFrame>
  ),
}

const HUB_PART_CHART: Record<string, () => ReactNode> = {
  'hub-staking': () => (
    <ChartFrame finding="Over half of all DOT supply was staked at the end of every month" note="The share of all DOT that was staked at the end of each month, from December 2025." source="data.parity.io (staked); Polkadot Hub chain state (all DOT)">
      <StakedOfAll staked={STAKED_MONTH_ENDS} supply={DOT_SUPPLY_MONTH_ENDS} />
    </ChartFrame>
  ),
  'hub-governance': () => (
    <ChartFrame finding="Referendum outcomes each month" note="Referenda decided from January to November 2026." source={SOURCE}>
      <ReferendaByMonth referenda={REFERENDA} />
    </ChartFrame>
  ),
  'hub-contracts': () => (
    <ChartFrame finding="Smart contracts on Polkadot Hub" note="Contracts in the chain’s state at the end of each month." source={HUB_STATE}>
      <Columns flat data={HUB_CONTRACTS_STATE} axisLabel="Contracts" valueLabel="EVM" partLabel="PVM" height={190} />
    </ChartFrame>
  ),
}

const Why = ({ paragraphs }: { paragraphs: readonly string[] }) => (
  <div className="grid max-w-[58ch] gap-4 lg:max-w-[66ch]">
    {paragraphs.map((p, i) => (
      <p key={i} className="text-pretty text-[16px] leading-[1.6] text-[color:color-mix(in_srgb,var(--eo-fg)_40%,var(--eo-fg2))] md:text-[17px] lg:text-[18px]">
        {rich(p)}
      </p>
    ))}
  </div>
)

const Status = ({ text }: { text: string }) => (
  <div className="grid max-w-[62ch] gap-2 rounded-xl bg-[color:var(--eo-raise)] px-5 py-4">
    <p className={T.label}>Status at the end of November</p>
    <p className="text-pretty text-[15px] leading-[1.55] text-[color:var(--eo-fg)] md:text-[16px]">{text}</p>
  </div>
)

const SourceLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={`${T.micro} relative underline decoration-[color:var(--eo-line-strong)] underline-offset-4 transition-colors hover:text-[color:var(--eo-fg2)] hover:decoration-[color:var(--eo-fg)] after:absolute after:-inset-x-2 after:-inset-y-[14px] after:content-[''] ${FOCUS}`}>
    {children}
  </a>
)

function byDate(changes: readonly ChainChange[]) {
  const groups: { when: string; items: ChainChange[] }[] = []
  for (const c of changes) {
    const last = groups[groups.length - 1]
    if (last?.when === c.when) last.items.push(c)
    else groups.push({ when: c.when, items: [c] })
  }
  return groups
}

const isSpan = (when: string) => / to /.test(when) || !/\d/.test(when)

const HEADING = 'font-serif font-normal leading-[1.15] tracking-tight text-[color:var(--eo-fg)]'

function ChangeList({ title, changes }: { title: string; changes: readonly ChainChange[] }) {
  const reduce = useReducedMotion()
  const groups = byDate(changes)
  const marked = groups.length > 1
  return (
    <div className="grid gap-6 lg:gap-8">
      <h3 className={HEADING} style={{ fontSize: SIZE.heading }}>
        {title}
      </h3>
      <motion.ol
        role="list"
        initial={reduce ? false : 'before'}
        whileInView="shown"
        viewport={{ once: true, amount: 0.15 }}
        className={`grid gap-[var(--gap)] [--clear:7px] [--gap:28px] [--half:4.5px] [--lh:26px] lg:[--gap:36px] ${marked ? 'lg:-ml-8' : ''}`}
      >
        {groups.map((g, i) => (
          <li key={g.when} className={`relative ${marked ? 'pl-6 lg:pl-8' : ''}`}>
            {i < groups.length - 1 && (
              <motion.span
                aria-hidden
                variants={{ before: { scaleY: 0 }, shown: { scaleY: 1, transition: { duration: 0.7, ease: EASE, delay: 0.2 + i * 0.12 } } }}
                className="absolute left-[4px] w-px origin-top bg-[color:var(--eo-line-strong)]"
                style={{
                  top: 'calc(var(--lh) / 2 + var(--half) + var(--clear))',
                  bottom: 'calc(var(--half) + var(--clear) - var(--gap) - var(--lh) / 2)',
                }}
              />
            )}
            {marked && (
              <motion.span
                aria-hidden
                variants={{ before: { opacity: 0, scale: 0.4 }, shown: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: EASE, delay: i * 0.12 } } }}
                className={`absolute left-0 h-[9px] w-[9px] rounded-full ${isSpan(g.when) ? 'shadow-[inset_0_0_0_1.5px_var(--eo-data)]' : 'bg-[color:var(--eo-data)]'}`}
                style={{ top: 'calc(var(--lh) / 2 - var(--half))' }}
              />
            )}
            <p className="font-serif text-[17px] leading-[var(--lh)] tracking-tight tabular-nums text-[color:var(--eo-fg)] lg:text-[18px]">{g.when}</p>
            <ul role="list" className="mt-1.5 grid gap-5">
              {g.items.map((c, j) => (
                <li key={c.what} className="grid max-w-[58ch] justify-items-start gap-2 lg:max-w-[66ch]">
                  <span className="text-balance text-[16px] leading-[1.6] text-[color:var(--eo-fg2)] md:text-pretty md:text-[17px]">{unbroken(c.what)}</span>
                  {(j === g.items.length - 1 || g.items[j + 1].href !== c.href) &&
                    (c.more?.length ? (
                      <span className="flex flex-wrap gap-x-5">
                        {[{ href: c.href, source: c.source }, ...c.more].map((s) => (
                          <SourceLink key={s.href} href={s.href}>
                            {s.source}
                          </SourceLink>
                        ))}
                      </span>
                    ) : (
                      <SourceLink href={c.href}>{c.source}</SourceLink>
                    ))}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </motion.ol>
    </div>
  )
}

function HubPart({ id, title, text, clear }: { id: string; title: string; text: readonly string[]; clear: number }) {
  const chart = HUB_PART_CHART[id]
  return (
    <div className="grid gap-7">
      <Reveal className="grid gap-4">
        <h3 id={id} tabIndex={-1} className={`${HEADING} ${LANDING}`} style={{ fontSize: SIZE.heading, scrollMarginTop: below(clear + 24) }}>
          {title}
        </h3>
        <Why paragraphs={text} />
      </Reveal>
      {chart && (
        <Reveal delay={0.06} className={UNRULED}>
          {chart()}
        </Reveal>
      )}
    </div>
  )
}

export const ChainBody = memo(function ChainBody({ id, clear }: { id: ChainId; clear: number }) {
  const copy: ChainCopy | undefined = CHAIN_COPY[id]
  const later = id === 'people'
  const status = copy?.status ? (
    <Reveal>
      <Status text={copy.status} />
    </Reveal>
  ) : null
  const chart = id === 'hub' ? null : <Reveal className={`min-w-0 ${UNRULED}`}>{CHART[id]()}</Reveal>
  const changes = copy?.changes.filter((c) => !c.inFigures) ?? []
  return (
    <div className="grid min-w-0 gap-10 lg:gap-12">
      <Reveal className="grid gap-10 pb-6 pt-1 lg:gap-12 lg:pb-12">
        <ChainNow id={id} />
        <ChainFigures items={FIGURES[id].items} />
      </Reveal>

      {copy?.why.length ? (
        <Reveal>
          <Why paragraphs={copy.why} />
        </Reveal>
      ) : null}

      {!later && status}

      {id === 'hub' ? (
        <div className="grid gap-16 lg:gap-24">
          {(copy?.parts ?? []).map((p) => (
            <HubPart key={p.id} id={p.id} title={p.title} text={p.text} clear={clear} />
          ))}
        </div>
      ) : (
        !later && chart
      )}

      {changes.length ? (
        <Reveal className="pt-4 lg:pt-8">
          <ChangeList title="What changed in 2026" changes={changes} />
        </Reveal>
      ) : null}

      {later && status}

    </div>
  )
})

const STEP_CHAIN: readonly [string, ChainId][] = [
  ['Bulletin', 'bulletin'],
  ['Polkadot Hub', 'hub'],
  ['People', 'people'],
]

export const ChainFit = memo(function ChainFit({ clear, onRef, centred }: { clear: number; onRef?: (el: HTMLElement | null) => void; centred?: boolean }) {
  return (
    <section
      ref={onRef}
      id="fit"
      aria-labelledby="fit-title"
      style={{ scrollMarginTop: below(clear), '--eo-data': 'var(--eo-fg2)' } as CSSProperties}
      className={`grid gap-12 px-4 pb-20 pt-12 lg:gap-16 lg:px-0 lg:pb-32 lg:pt-24 ${centred ? 'mx-auto max-w-[1180px] lg:pt-40' : ''}`}
    >
      <div className={`grid gap-5 ${centred ? 'justify-items-center text-center' : ''}`}>
        <h2 id="fit-title" tabIndex={-1} className={`${centred ? 'lg:max-w-none lg:whitespace-nowrap' : ''} max-w-[18ch] text-balance font-serif leading-[1.05] tracking-tight text-[color:var(--eo-fg)] ${LANDING}`} style={{ fontSize: SIZE.title }}>
          <WordsReveal text={CHAIN_FIT.title} />
        </h2>
        <p className={`${centred ? 'lg:max-w-none' : ''} max-w-[40ch] text-pretty font-serif leading-[1.3] tracking-tight text-[color:var(--eo-fg)]`} style={{ fontSize: 'clamp(1.125rem, 1.45vw, 1.375rem)' }}>
          <WordsReveal text={CHAIN_FIT.lede} delay={0.45} stagger={0.03} />
        </p>
      </div>

      <Reveal className="min-w-0">
        <FitFlow steps={CHAIN_FIT.steps.map((s) => ({ ...s, chain: STEP_CHAIN.find(([name]) => s.where.includes(name))?.[1] ?? 'hub' }))} />
      </Reveal>

      <Reveal className={`grid gap-6 ${centred ? 'justify-items-center pt-8 text-center' : ''}`}>
        <figure className={`grid gap-4 ${centred ? 'justify-items-center text-center' : ''}`}>
          <blockquote className="max-w-[26ch] text-balance font-serif text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.2] tracking-tight text-[color:var(--eo-fg)]">
            “Polkadot is building a new social layer for a different kind of internet.”
          </blockquote>
          <figcaption className={T.micro}>
            <a className={SOURCE_LINK} href="https://polkadot.com/philosophy" target="_blank" rel="noreferrer">
              polkadot.com/philosophy
            </a>
          </figcaption>
        </figure>
      </Reveal>
    </section>
  )
})
