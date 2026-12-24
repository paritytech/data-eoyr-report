import { memo, type CSSProperties, type MouseEvent } from 'react'
import { CHAINS, CHAIN_YEAR, type ChainId } from '../content'
import { COMPARED } from '../data/network2026'
import { ON_CHAIN_COMPARED } from '../data/onChainCompared'
import { CORETIME_COMPARED } from '../data/coretime2026'
import { T, fmt } from './charts'
import { below } from './ChainMap'
import { LANDING } from './ChainSections'
import { chainColour } from './chainGeometry'

const millions = (n: number) => `${(n / 1e6).toFixed(1)}M`
const dollars = (n: number) => `$${(n / 1e6).toFixed(1)}M`
const percent = (n: number) => `${n.toFixed(1)}%`
const signed = (n: number, digits: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)}${unit}`

interface Row {
  label: string
  key: string
  format: (n: number) => string
  change: 'percent' | 'points'
}

const GROUPS: readonly { chain: ChainId | null; rows: readonly Row[] }[] = [
  {
    chain: null,
    rows: [
      { label: 'Transactions', key: 'transactions', format: millions, change: 'percent' },
      { label: 'Cross-chain messages', key: 'xcm', format: fmt.int, change: 'percent' },
      { label: 'DOT issued', key: 'dot_issued', format: millions, change: 'percent' },
    ],
  },
  { chain: 'relay', rows: [{ label: 'Six-second slots that produced a block', key: 'slots', format: percent, change: 'points' }] },
  {
    chain: 'hub',
    rows: [
      { label: 'DOT staked at 30 November', key: 'staked', format: millions, change: 'percent' },
      { label: 'Referenda decided', key: 'referenda', format: fmt.int, change: 'percent' },
      { label: 'Treasury payouts', key: 'payouts', format: dollars, change: 'percent' },
    ],
  },
  {
    chain: 'coretime',
    rows: [
      { label: 'Cores renewed', key: 'renewals', format: fmt.int, change: 'percent' },
      { label: 'Cores bought on the open market', key: 'purchases', format: fmt.int, change: 'percent' },
    ],
  },
  { chain: 'collectives', rows: [{ label: 'Fellowship referenda approved', key: 'fellowship_referenda', format: fmt.int, change: 'percent' }] },
]

const VALUES: Record<string, readonly [number, number]> = { ...COMPARED, ...CORETIME_COMPARED, ...ON_CHAIN_COMPARED }

const nameOf = (id: ChainId) => CHAINS.find((c) => c.id === id)?.name ?? id

const SIZE = { name: 'clamp(2.75rem, 5vw, 4.5rem)', line: 'clamp(1.125rem, 1.45vw, 1.375rem)' }

const FOCUS = 'rounded-[2px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--eo-fg)]'

export const ChainYear = memo(function ChainYear({
  on,
  clear,
  className = '',
  onGo,
}: {
  on: boolean
  clear: number
  className?: string
  onGo?: (id: ChainId) => void
}) {
  const go = (id: ChainId) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onGo || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onGo(id)
  }
  return (
    <section
      id="network-2026"
      aria-labelledby="network-2026-title"
      data-on={on}
      style={{ '--eo-data': 'var(--eo-fg2)', scrollMarginTop: below(clear) } as CSSProperties}
      className={`grid gap-8 px-4 pb-20 pt-8 lg:px-0 lg:pb-32 lg:pt-8 ${className}`}
    >
      <header className="grid gap-5">
        <h2 id="network-2026-title" tabIndex={-1} className={`font-serif leading-none tracking-tight text-[color:var(--eo-fg)] ${LANDING}`} style={{ fontSize: SIZE.name }}>
          {CHAIN_YEAR.title}
        </h2>
        <p className="max-w-[40ch] text-pretty font-serif leading-[1.3] tracking-tight text-[color:var(--eo-fg)] lg:max-w-[56ch]" style={{ fontSize: SIZE.line }}>
          {CHAIN_YEAR.role}
        </p>
      </header>

      <div className="grid gap-5">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">2026 compared with 2025</caption>
          <thead>
            <tr className={T.micro}>
              <th scope="col" className="pb-2 font-normal">
                <span className="sr-only">Measure</span>
              </th>
              <th scope="col" className="pb-2 pl-3 text-right font-normal">2025</th>
              <th scope="col" className="pb-2 pl-3 text-right font-normal">2026</th>
              <th scope="col" className="pb-2 pl-3 text-right font-normal">Change</th>
            </tr>
          </thead>
          {GROUPS.map((g, k) => (
            <tbody key={g.chain ?? 'network'}>
              <tr>
                <th scope="rowgroup" colSpan={4} className={`pb-2 font-normal ${k === 0 ? 'pt-1' : 'pt-7'}`}>
                  {g.chain ? (
                    <a href={`#${g.chain}`} onClick={go(g.chain)} className={`inline-flex items-center gap-2 text-[13px] leading-[1.4] text-[color:var(--eo-fg2)] underline-offset-4 hover:underline ${FOCUS}`}>
                      <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: chainColour(g.chain) }} />
                      {nameOf(g.chain)}
                    </a>
                  ) : (
                    <span className={T.label}>{CHAIN_YEAR.whole}</span>
                  )}
                </th>
              </tr>
              {g.rows.map((r) => {
                const [before, now] = VALUES[r.key]
                const change = r.change === 'percent' ? signed(((now - before) / before) * 100, 0, '%') : signed(now - before, 1, ' pts')
                return (
                  <tr key={r.key} className="border-t border-[color:var(--eo-line)]">
                    <th scope="row" className="py-3 pr-2 text-[15px] font-normal leading-[1.4] text-[color:var(--eo-fg)]">{r.label}</th>
                    <td className="py-3 pl-3 text-right text-[15px] tabular-nums text-[color:var(--eo-fg2)]">{r.format(before)}</td>
                    <td className="py-3 pl-3 text-right text-[15px] font-medium tabular-nums text-[color:var(--eo-fg)]">{r.format(now)}</td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right text-[13px] tabular-nums text-[color:var(--eo-fg2)]">{change}</td>
                  </tr>
                )
              })}
            </tbody>
          ))}
        </table>
        <p className={`max-w-[70ch] ${T.micro}`}>{CHAIN_YEAR.note}</p>
      </div>
    </section>
  )
})
