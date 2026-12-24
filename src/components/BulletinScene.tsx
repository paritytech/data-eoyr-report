import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { T, useWidth } from './charts'
import { ChainMark } from './ChainMap'
import { Controls, usePlayer } from './FlowPlayer'

const OUT = [0.16, 1, 0.3, 1] as const
const HOP = [0.45, 0, 0.25, 1] as const
const TEAL = 'var(--eo-chain-bulletin)'
const READER = 'var(--eo-chain-hub)'
const PIECES = 8
const ID = 'bafk2bzace…3xq7'

type Part = 'store' | 'fetch'
const BEATS: readonly { part: Part; say: string; ms: number }[] = [
  { part: 'store', say: 'A file is sent to the Bulletin chain.', ms: 3600 },
  { part: 'store', say: 'A large file goes in pieces and each of the chain’s collators keeps a copy of every piece.', ms: 4600 },
  { part: 'store', say: 'Each piece is filed under its hash and the file under one identifier built from those hashes, a fingerprint of its contents.', ms: 5500 },
  { part: 'fetch', say: 'Anyone with the identifier can fetch the file over IPFS from the chain’s nodes, with no account.', ms: 5300 },
  { part: 'fetch', say: 'The pieces come back and the file is whole again.', ms: 4600 },
  { part: 'fetch', say: 'The reader works out its hash again. It matches the identifier, so the file is exactly the one that was stored.', ms: 6200 },
]
const GROUPS = [
  ['store', 'Store a file'],
  ['fetch', 'Fetch it'],
] as const

const CHARS = 'abcdefghijklmnopqrstuvwxyz234567'

const SET = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const

function PieceSet({ cell }: { cell: number }) {
  const step = cell * 1.5
  return (
    <>
      {SET.map(([cx, cy], k) => (
        <rect key={k} x={cx * step - cell / 2} y={cy * step - cell / 2} width={cell} height={cell} rx={cell * 0.25} fill={TEAL} />
      ))}
    </>
  )
}

function Scramble({ run, text }: { run: boolean; text: string }) {
  const [shown, setShown] = useState(run ? '' : text)
  useEffect(() => {
    if (!run) {
      setShown(text)
      return
    }
    let n = 0
    const id = window.setInterval(() => {
      n += 1
      const fixed = Math.floor(n / 2)
      setShown(
        text
          .split('')
          .map((c, k) => (k < fixed || c === '…' ? c : CHARS[Math.floor(Math.random() * CHARS.length)]))
          .join(''),
      )
      if (fixed >= text.length) window.clearInterval(id)
    }, 45)
    return () => window.clearInterval(id)
  }, [run, text])
  return <>{shown}</>
}

function FileMark({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  const w = s * 0.72
  const h = s
  const f = s * 0.24
  return (
    <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
      <path d={`M0 6 Q0 0 6 0 H${w - f} L${w} ${f} V${h - 6} Q${w} ${h} ${w - 6} ${h} H6 Q0 ${h} 0 ${h - 6} Z`} fill="color-mix(in srgb, var(--eo-fg) 8%, var(--eo-bg))" stroke={color} strokeOpacity={0.7} strokeWidth={1.2} />
      <path d={`M${w - f} 0 V${f} H${w}`} fill="none" stroke={color} strokeOpacity={0.7} strokeWidth={1.2} />
      {[0.42, 0.56, 0.7].map((k) => (
        <line key={k} x1={w * 0.2} x2={w * (k === 0.7 ? 0.55 : 0.8)} y1={h * k} y2={h * k} stroke={color} strokeOpacity={0.5} strokeWidth={1.2} strokeLinecap="round" />
      ))}
    </g>
  )
}

export function BulletinScene() {
  const box = useRef<HTMLDivElement>(null)
  const [ref, width] = useWidth<HTMLDivElement>()
  const seen = useInView(box, { amount: 0.3 })
  const reduce = !!useReducedMotion()
  const p = usePlayer(BEATS, seen && !reduce)
  const i = reduce ? BEATS.length - 1 : p.i
  const narrow = width > 0 && width < 560

  const turn = useMotionValue(0)
  useAnimationFrame((_, dt) => {
    if (p.playing) turn.set((turn.get() + dt * 0.012) % 360)
  })

  const H = narrow ? 610 : 336
  const W = width || 1
  const C = narrow ? { x: W / 2, y: 250 } : { x: W / 2, y: 152 }
  const R = narrow ? 86 : 104
  const FILE = narrow ? { x: W / 2, y: 40 } : { x: Math.max(70, W * 0.14), y: C.y }
  const READ = narrow ? { x: W / 2, y: 500 } : { x: Math.min(W - 90, W * 0.86), y: C.y }
  const angle = (k: number, extra = 0) => ((k * 360) / PIECES + extra) * (Math.PI / 180)
  const onOrbit = (k: number, rot: number) => ({ x: C.x + Math.cos(angle(k, rot)) * R, y: C.y + Math.sin(angle(k, rot)) * R })
  const held = i >= 1 && i <= 3
  const flying = i === 4

  const rotate = useTransform(turn, (v) => `rotate(${v} ${C.x} ${C.y})`)
  const [leaveAt, setLeaveAt] = useState(0)
  useEffect(() => {
    if (flying) setLeaveAt(turn.get())
  }, [flying, turn])

  const ring = R + (narrow ? 26 : 30)
  const circ = 2 * Math.PI * ring
  const S = narrow ? 34 : 40

  return (
    <div className="rounded-[20px] px-5 pb-5 pt-6 md:px-8 md:pb-6 md:pt-7" style={{ boxShadow: 'inset 0 0 0 1px var(--eo-line)' }}>
      {!reduce && (
        <div aria-live="polite" className="mb-2 min-h-[4.2rem] md:min-h-[3rem]">
          <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: OUT }} className={`max-w-[62ch] ${T.title}`}>
            {BEATS[i].say}
          </motion.p>
        </div>
      )}
      <div
        ref={(el) => {
          box.current = el
          ref.current = el
        }}
        role="img"
        aria-label="The Bulletin chain at the centre with its collators circling it. A large file is sent to the chain in pieces; each collator keeps a copy of every piece and the file is filed under one identifier built from the pieces’ hashes. Anyone with the identifier can fetch it over IPFS from the chain’s nodes, with no account; the pieces come back, the file is whole again and its hash matches the identifier."
        className="relative"
        style={{ height: H }}
      >
        {width > 0 && (
          <svg aria-hidden width={W} height={H} className="absolute inset-0 overflow-visible">
            <defs>
              <radialGradient id="bulletin-glow">
                <stop offset="0" stopColor="var(--eo-chain-bulletin)" stopOpacity="0.28" />
                <stop offset="1" stopColor="var(--eo-chain-bulletin)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx={C.x} cy={C.y} r={R * 0.9} fill="url(#bulletin-glow)" />
            <circle cx={C.x} cy={C.y} r={ring} fill="none" stroke="var(--eo-line)" strokeWidth={1} />
            <motion.circle
              cx={C.x}
              cy={C.y}
              r={ring}
              fill="none"
              stroke={TEAL}
              strokeWidth={2}
              strokeLinecap="round"
              transform={`rotate(-90 ${C.x} ${C.y})`}
              strokeDasharray={circ}
              initial={false}
              animate={{ strokeDashoffset: i >= 2 ? 0 : circ, opacity: i >= 2 ? 0.9 : 0 }}
              transition={{ duration: 1.2, ease: OUT }}
              style={{ filter: 'drop-shadow(0 0 4px var(--eo-chain-bulletin))' }}
            />

            <motion.g transform={rotate}>
              {Array.from({ length: PIECES }, (_, k) => {
                const o = onOrbit(k, 0)
                return (
                  <g key={k} transform={`translate(${o.x} ${o.y})`}>
                    <circle r={narrow ? 9 : 11} fill="var(--eo-bg)" stroke={TEAL} strokeOpacity={0.55} strokeWidth={1} />
                    <motion.g
                      initial={false}
                      animate={{ opacity: held ? 1 : 0, scale: held ? 1 : 0.3 }}
                      transition={{ duration: 0.6, ease: OUT, delay: i === 1 ? 0.9 + k * 0.08 : 0 }}
                      style={{ filter: held ? 'drop-shadow(0 0 3px var(--eo-chain-bulletin))' : undefined }}
                    >
                      <PieceSet cell={narrow ? 2.2 : 2.6} />
                    </motion.g>
                  </g>
                )
              })}
            </motion.g>

            <motion.g initial={false} animate={{ opacity: i === 0 ? 1 : 0.25 }} transition={{ duration: 0.6 }}>
              <FileMark x={FILE.x} y={FILE.y} s={S} color="var(--eo-fg)" />
              <text x={FILE.x} y={FILE.y + S / 2 + 18} textAnchor="middle" fontSize={13} fill="var(--eo-fg2)">
                A file
              </text>
            </motion.g>

            {!reduce && p.playing && i === 0 && Array.from({ length: PIECES }, (_, k) => <Flight key={`in${k}`} from={FILE} to={{ x: C.x + (k - 3.5) * 5, y: C.y }} delay={0.3 + k * 0.06}><OnePiece /></Flight>)}
            {!reduce && p.playing && i === 1 && Array.from({ length: PIECES }, (_, k) => <Flight key={`out${k}`} from={C} to={onOrbit(k, turn.get())} delay={k * 0.08}><PieceSet cell={narrow ? 2.2 : 2.6} /></Flight>)}
            {!reduce && p.playing && flying && Array.from({ length: PIECES }, (_, k) => <Flight key={`back${k}`} from={onOrbit(k, leaveAt)} to={{ x: READ.x + (k - 3.5) * 4, y: READ.y }} delay={0.2 + k * 0.1}><OnePiece /></Flight>)}

            <g>
              <circle cx={READ.x} cy={READ.y} r={narrow ? 22 : 26} fill="color-mix(in srgb, var(--eo-fg) 6%, var(--eo-bg))" stroke={READER} strokeOpacity={i >= 3 ? 0.8 : 0.3} strokeWidth={1.2} style={{ transition: 'stroke-opacity 500ms' }} />
              <g transform={`translate(${READ.x - 9} ${READ.y - 9})`} stroke="var(--eo-fg)" strokeWidth={1.4} fill="none" strokeLinecap="round">
                <circle cx="9" cy="9" r="8" />
                <path d="M1 9h16M9 1a12 12 0 010 16M9 1a12 12 0 000 16" />
              </g>
              <text x={READ.x} y={READ.y + (narrow ? 22 : 26) + 18} textAnchor="middle" fontSize={13} fill="var(--eo-fg2)">
                Anyone
              </text>
              <AnimatePresence>
                {i >= 4 && (
                  <motion.g key="whole" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: OUT, delay: reduce ? 0 : 1.6 }} style={{ transformOrigin: `${READ.x}px ${READ.y - S}px` }}>
                    <FileMark x={READ.x} y={READ.y - (narrow ? 22 : 26) - S / 2 - 10} s={S} color={TEAL} />
                  </motion.g>
                )}
              </AnimatePresence>
            </g>
          </svg>
        )}

        {width > 0 && (
          <div className="absolute grid place-items-center rounded-[22px]" style={{ left: C.x - 34, top: C.y - 34, width: 68, height: 68, background: 'linear-gradient(160deg, color-mix(in srgb, var(--eo-fg) 9%, var(--eo-bg)), var(--eo-bg))', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--eo-chain-bulletin) 40%, transparent), 0 10px 30px -12px rgba(0,0,0,0.8)' }}>
            <ChainMark id="bulletin" size={38} />
          </div>
        )}

        {width > 0 && (
          <>
            <AnimatePresence>
              {i >= 2 && (
                <motion.div key="id" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: OUT }} className="absolute whitespace-nowrap rounded-full px-3 py-1 font-mono text-[12px] text-[color:var(--eo-fg)]" style={{ x: '-50%', left: C.x, top: C.y + ring + 10, background: 'color-mix(in srgb, var(--eo-chain-bulletin) 14%, transparent)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--eo-chain-bulletin) 45%, transparent)' }}>
                  <Scramble run={!reduce && i === 2 && p.playing} text={ID} />
                </motion.div>
              )}
            </AnimatePresence>
            {i >= 3 && (
              <motion.div
                key="ask"
                initial={reduce || i > 3 ? false : { left: C.x, top: C.y + ring + 10, opacity: 0 }}
                animate={{ left: READ.x, top: narrow ? READ.y + 48 : READ.y + 52, opacity: 1 }}
                transition={{ duration: 1.6, ease: HOP }}
                className="absolute whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[11px] text-[color:var(--eo-fg)]"
                style={{ x: '-50%', background: 'color-mix(in srgb, var(--eo-chain-hub) 14%, transparent)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--eo-chain-hub) 45%, transparent)' }}
              >
                {ID}
              </motion.div>
            )}
            <AnimatePresence>
              {i === 5 && (
                <motion.span
                  key="match"
                  initial={reduce ? false : { opacity: 0, y: 6, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: OUT, delay: reduce ? 0 : 0.8 }}
                  className="absolute inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] leading-none text-[color:var(--eo-fg)]"
                  style={{ x: '-50%', left: READ.x, top: narrow ? READ.y + 76 : READ.y + 80, background: 'color-mix(in srgb, var(--eo-chain-hub) 14%, transparent)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--eo-chain-hub) 45%, transparent)' }}
                >
                  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke={READER} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 6.2l2.2 2.2 4.8-5" />
                  </svg>
                  Matches its identifier
                </motion.span>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
      {!reduce && (
        <div className="mt-2">
          <Controls p={p} beats={BEATS} groups={GROUPS} />
        </div>
      )}
    </div>
  )
}

function OnePiece() {
  return <rect x={-4} y={-4} width={8} height={8} rx={2} fill={TEAL} />
}

function Flight({ from, to, delay, children }: { from: { x: number; y: number }; to: { x: number; y: number }; delay: number; children: ReactNode }) {
  const t = useMotionValue(0)
  const x = useTransform(t, [0, 1], [from.x, to.x])
  const y = useTransform(t, [0, 1], [from.y, to.y])
  const opacity = useTransform(t, [0, 0.1, 0.85, 1], [0, 1, 1, 0])
  useEffect(() => {
    const c = animate(t, 1, { duration: 1.1, ease: HOP, delay })
    return () => c.stop()
  }, [t, delay])
  return <motion.g style={{ x, y, opacity, filter: 'drop-shadow(0 0 5px var(--eo-chain-bulletin))' }}>{children}</motion.g>
}
