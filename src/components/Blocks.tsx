import { type CSSProperties, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { T } from './charts'

const DATA = 'var(--eo-data)'

const Note = ({ children }: { children: ReactNode }) => <p className={`max-w-[46ch] ${T.caption}`}>{children}</p>
const Label = ({ children }: { children: ReactNode }) => <span className={`${T.label} whitespace-nowrap`}>{children}</span>

function Ring({ size, solid, label, sub }: { size: number; solid: boolean; label: string; sub: string }) {
  const reduce = useReducedMotion()
  const n = 22
  const r = size / 2 - 8
  return (
    <div className="grid justify-items-center gap-2.5 text-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${sub}`}>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2
          const cx = size / 2 + r * Math.cos(a)
          const cy = size / 2 + r * Math.sin(a)
          return solid ? (
            <circle key={i} cx={cx} cy={cy} r="5" fill={DATA} style={reduce ? undefined : ({ animation: 'eo-round 6.6s linear infinite', animationDelay: `${(i / n) * 6.6}s`, opacity: 0.45 } as CSSProperties)} />
          ) : (
            <circle key={i} cx={cx} cy={cy} r="4.5" fill="none" stroke="var(--eo-fg3)" strokeWidth="1.2" />
          )
        })}
      </svg>
      <span className="grid gap-0.5">
        <span className="text-[14px] font-medium text-[color:var(--eo-fg)]">{label}</span>
        <span className={T.micro}>{sub}</span>
      </span>
    </div>
  )
}

const ALIASES = [
  { app: 'In one application', cells: [1, 0, 1, 1, 0] },
  { app: 'In another', cells: [0, 1, 1, 0, 1] },
  { app: 'In a third', cells: [1, 1, 0, 0, 1] },
]

export function PersonhoodPicture() {
  const reduce = useReducedMotion()
  return (
    <div className="grid gap-8">
      {!reduce && <style>{'@keyframes eo-round { 0%, 100% { opacity: 0.45 } 4% { opacity: 1 } 12% { opacity: 0.45 } }'}</style>}
      <div className="grid gap-4">
        <div className="grid grid-cols-2 items-start gap-6">
          <Ring size={148} solid label="Attested accounts" sub="Vouched for by an approved attester" />
          <Ring size={148} solid={false} label="Verified persons" sub="Not enabled at the end of November" />
        </div>
        <Note>A proof shows that an account is a member of a ring. It does not show which member.</Note>
      </div>
      <div className="grid gap-3">
        <div className="grid gap-2.5" role="img" aria-label="One member has a different alias in each application.">
          {ALIASES.map((a) => (
            <div key={a.app} className="grid grid-cols-[minmax(0,9.5rem)_auto] items-center gap-4 border-t border-[color:var(--eo-line)] pt-2.5 first:border-t-0 first:pt-0">
              <Label>{a.app}</Label>
              <span className="flex gap-[3px]">
                {a.cells.map((on, i) => (
                  <span key={i} className="h-3 w-3 rounded-[2px]" style={{ background: DATA, opacity: on ? 1 : 0.2 }} />
                ))}
              </span>
            </div>
          ))}
        </div>
        <Note>Each member has a separate alias for each application and always the same one there. Other modules accept an alias in place of an account, so their records cannot be linked to the member’s account.</Note>
      </div>
    </div>
  )
}
