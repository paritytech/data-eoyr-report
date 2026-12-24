import { motionValue } from 'framer-motion'
import { CHAINS, type Chain, type ChainId } from '../content'

export const SIZE = 600
export const C = SIZE / 2
export const RING = 100
export const ORBIT = 205
export const NODE = 30
export const OUTER = 286

export const MAP_ORDER: readonly ChainId[] = ['hub', 'coretime', 'people', 'bulletin', 'collectives', 'bridge']

export const AROUND: readonly Chain[] = MAP_ORDER.map((id) => CHAINS.find((c) => c.id === id)).filter((c): c is Chain => Boolean(c))

export const PLACE = Object.fromEntries(
  CHAINS.map((c) => {
    const k = MAP_ORDER.indexOf(c.id)
    if (k < 0) return [c.id, { x: C, y: C, ux: 0, uy: 0, angle: 0 }]
    const angle = ((-90 + (360 / MAP_ORDER.length) * k) * Math.PI) / 180
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)]
    return [c.id, { x: C + ORBIT * ux, y: C + ORBIT * uy, ux, uy, angle }]
  }),
) as Record<ChainId, { x: number; y: number; ux: number; uy: number; angle: number }>

export type Line = readonly [ChainId, ChainId]

export const LINES: readonly Line[] = [...MAP_ORDER.map((id) => ['relay', id] as const), ['hub', 'bridge']]

export function ends([a, b]: Line) {
  const [p, q] = [PLACE[a], PLACE[b]]
  const length = Math.hypot(q.x - p.x, q.y - p.y)
  const [ux, uy] = [(q.x - p.x) / length, (q.y - p.y) / length]
  const [from, to] = [a === 'relay' ? RING : NODE, NODE]
  return { x1: p.x + ux * from, y1: p.y + uy * from, x2: q.x - ux * to, y2: q.y - uy * to }
}

export const chainColour = (id: ChainId) => `var(--eo-chain-${id})`

const ROW = { outer: 96, gap: 6.2, pitch: 4.7 }
export const DOT_PITCH = ROW.pitch

export interface Dot {
  r: number
  a: number
  row: number
}

export function validatorRing(count: number): Dot[] {
  const dots: Dot[] = []
  for (let row = 0; dots.length < count; row++) {
    const r = ROW.outer - row * ROW.gap
    const n = Math.min(Math.floor((2 * Math.PI * r) / ROW.pitch), count - dots.length)
    for (let j = 0; j < n; j++) dots.push({ r, a: -Math.PI / 2 + ((j + (row % 2) / 2) / n) * 2 * Math.PI, row })
  }
  return dots
}

export function outerRing(count: number): number[] {
  const sectors = MAP_ORDER.length
  const each = Math.ceil(count / sectors)
  const sector = (2 * Math.PI) / sectors
  return Array.from({ length: count }, (_, i) => {
    const [s, j] = [Math.floor(i / each), i % each]
    return -Math.PI / 2 + s * sector + sector * (0.2 + (0.6 * (j + 0.5)) / each)
  })
}

export const SEAT = motionValue({ x: typeof window === 'undefined' ? 0 : window.innerWidth / 2, y: typeof window === 'undefined' ? 0 : window.innerHeight * 0.4 })
