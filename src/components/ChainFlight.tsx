import { animate, cubicBezier } from 'framer-motion'
import { DARK_TONE } from './scenes'

const FLY = { seconds: 0.65, ease: cubicBezier(0.65, 0, 0.35, 1), arc: 0.18, arcMax: 120, fill: 0.4 }

export function flyMark(from: DOMRect, to: HTMLElement, onLanded: () => void, avoid?: { x: number; y: number }): () => void {
  const mark = to.querySelector('svg')
  if (!mark) {
    onLanded()
    return () => {}
  }
  const end = to.getBoundingClientRect()
  const a = { x: from.left + from.width / 2, y: from.top + from.height / 2 }
  const [s0, size] = [from.width / (end.width || 1), end.width]
  const path = () => {
    const box = to.getBoundingClientRect()
    const b = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const off = Math.min(FLY.arc * length, FLY.arcMax)
    let [nx, ny] = length ? [(a.y - b.y) / length, (b.x - a.x) / length] : [0, 0]
    if (avoid && nx * (avoid.x - a.x) + ny * (avoid.y - a.y) > 0) [nx, ny] = [-nx, -ny]
    return { b, ctrl: { x: (a.x + b.x) / 2 + nx * off, y: (a.y + b.y) / 2 + ny * off } }
  }

  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'fixed', inset: '0', zIndex: '70', pointerEvents: 'none' })
  for (const [k, v] of Object.entries(DARK_TONE)) layer.style.setProperty(k, v)
  const copy = mark.cloneNode(true) as SVGElement
  Object.assign(copy.style, { position: 'absolute', left: '0', top: '0', width: `${size}px`, height: `${size}px`, transformOrigin: '50% 50%', willChange: 'transform' })
  layer.appendChild(copy)

  const disc = copy.querySelector('circle')
  const glyph = copy.querySelector('g')
  const outline = glyph?.cloneNode(true) as SVGGElement | undefined
  if (disc && glyph && outline) {
    outline.style.color = disc.getAttribute('fill') ?? ''
    copy.appendChild(outline)
    disc.setAttribute('stroke', 'var(--eo-fg3)')
    disc.setAttribute('stroke-width', '1.25')
  }

  const place = (t: number) => {
    const { b, ctrl } = path()
    const u = 1 - t
    const x = u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x
    const y = u * u * a.y + 2 * u * t * ctrl.y + t * t * b.y
    const filled = Math.min(1, t / FLY.fill)
    if (disc && glyph && outline) {
      disc.style.fillOpacity = String(filled)
      disc.style.strokeOpacity = String(1 - filled)
      glyph.style.opacity = String(filled)
      outline.style.opacity = String(1 - filled)
    }
    copy.style.transform = `translate3d(${x - size / 2}px, ${y - size / 2}px, 0) scale(${s0 + (1 - s0) * t})`
  }
  place(0)
  to.style.visibility = 'hidden'
  document.body.appendChild(layer)
  let done = false
  const finish = () => {
    if (done) return
    done = true
    to.style.visibility = ''
    layer.remove()
    onLanded()
  }
  const run = animate(0, 1, { duration: FLY.seconds, ease: FLY.ease, onUpdate: place, onComplete: finish })
  return () => {
    run.stop()
    finish()
  }
}
