import { useEffect, useState, type RefObject } from 'react'
import { CHAIN_NOW_SNAPSHOT } from '../data/chainNow'
import { readChainNow, type ChainReading, type NowChain } from './chainReads'

export type NowState = 'waiting' | 'reading' | 'read' | 'snapshot'

const PATIENCE_MS = 16_000
const NEAR = '300px 0px'

const asked = new Map<NowChain, Promise<ChainReading>>()

function readOnce<C extends NowChain>(chain: C): Promise<ChainReading<C>> {
  let read = asked.get(chain)
  if (!read) {
    read = readChainNow(chain)
    asked.set(chain, read)
  }
  return read as Promise<ChainReading<C>>
}

export function useChainNow<C extends NowChain>(chain: C, near: RefObject<Element | null>): { state: NowState; reading: ChainReading<C> } {
  const [state, setState] = useState<NowState>('waiting')
  const [reading, setReading] = useState<ChainReading<C>>(CHAIN_NOW_SNAPSHOT[chain])

  useEffect(() => {
    const el = near.current
    if (!el) return
    let alive = true
    let patience = 0
    let gaveUp = false
    const start = () => {
      setState('reading')
      patience = window.setTimeout(() => {
        if (!alive) return
        gaveUp = true
        setState('snapshot')
      }, PATIENCE_MS)
      readOnce(chain).then(
        (r) => {
          if (!alive || gaveUp) return
          window.clearTimeout(patience)
          setReading(r)
          setState('read')
        },
        () => {
          if (!alive) return
          window.clearTimeout(patience)
          setState('snapshot')
        },
      )
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        start()
      },
      { rootMargin: NEAR },
    )
    io.observe(el)
    return () => {
      alive = false
      io.disconnect()
      window.clearTimeout(patience)
    }
  }, [chain, near])

  return { state, reading }
}
