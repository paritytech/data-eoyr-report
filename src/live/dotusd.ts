import { useEffect, useRef, useState } from 'react'

const PROVIDERS = [
  { name: 'Parity', url: 'https://polkadot-asset-hub-rpc.polkadot.io' },
  { name: 'Dwellir', url: 'wss://asset-hub-polkadot-rpc.n.dwellir.com' },
  { name: 'PCF', url: 'wss://asset-hub-rpc-mercury.api.pcf.network' },
  { name: 'LuckyFriday', url: 'wss://rpc-asset-hub-polkadot.luckyfriday.io' },
  { name: 'Stakeworld', url: 'wss://rpc-asset-hub-polkadot.stakeworld.io' },
]

const PSM_DEBT_PREFIX = '0xa4e223159cdb2f877fe6909e78f91a5951836349f37422709bbacc73827a26a6'
const TIMESTAMP_NOW_KEY = '0xf0c365c3cf59d671eb72da0e7a4113c49f1f0515f462cdcf84e0f1d6045dfcbb'
const DECIMALS = 6
const TIMEOUT_MS = 8_000
const REFRESH_MS = 30_000

export interface LiveDotUsd {
  circulation: number
  block: number
  at: Date
  provider: string
}

type Call = (method: string, params: unknown[]) => Promise<unknown>

function httpCaller(url: string, signal: AbortSignal): Call {
  let id = 0
  return async (method, params) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
      signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const j = (await res.json()) as { result?: unknown; error?: { message?: string } }
    if (j.error) throw new Error(j.error.message ?? 'rpc error')
    return j.result
  }
}

function wsCaller(url: string, signal: AbortSignal): Promise<{ call: Call; close: () => void }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    const pending = new Map<number, { ok: (v: unknown) => void; ko: (e: Error) => void }>()
    let id = 0
    const fail = (e: Error) => {
      pending.forEach((p) => p.ko(e))
      pending.clear()
      reject(e)
    }
    signal.addEventListener('abort', () => {
      ws.close()
      fail(new Error('aborted'))
    })
    ws.onerror = () => fail(new Error('websocket error'))
    ws.onmessage = (e) => {
      const j = JSON.parse(String(e.data)) as { id?: number; result?: unknown; error?: { message?: string } }
      const p = j.id === undefined ? undefined : pending.get(j.id)
      if (!p) return
      pending.delete(j.id!)
      if (j.error) p.ko(new Error(j.error.message ?? 'rpc error'))
      else p.ok(j.result)
    }
    ws.onopen = () =>
      resolve({
        call: (method, params) =>
          new Promise((ok, ko) => {
            const n = ++id
            pending.set(n, { ok, ko })
            ws.send(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }))
          }),
        close: () => ws.close(),
      })
  })
}

function leUint(hex: string): bigint {
  const s = hex.startsWith('0x') ? hex.slice(2) : hex
  let v = 0n
  for (let i = s.length - 2; i >= 0; i -= 2) v = (v << 8n) | BigInt(parseInt(s.slice(i, i + 2), 16))
  return v
}

async function readWith(call: Call, provider: string): Promise<LiveDotUsd> {
  const hash = (await call('chain_getFinalizedHead', [])) as string
  const [header, keys, now] = await Promise.all([
    call('chain_getHeader', [hash]) as Promise<{ number: string }>,
    call('state_getKeysPaged', [PSM_DEBT_PREFIX, 100, null, hash]) as Promise<string[]>,
    call('state_getStorage', [TIMESTAMP_NOW_KEY, hash]) as Promise<string | null>,
  ])
  if (!keys.length) throw new Error('no PSM debt entries')
  const sets = (await call('state_queryStorageAt', [keys, hash])) as { changes: [string, string | null][] }[]
  let debt = 0n
  for (const [, value] of sets[0]?.changes ?? []) if (value) debt += leUint(value)
  const circulation = Number(debt / 10n ** BigInt(DECIMALS))
  return {
    circulation,
    block: parseInt(header.number, 16),
    at: new Date(now ? Number(leUint(now)) : Date.now()),
    provider,
  }
}

async function readFrom(p: (typeof PROVIDERS)[number]): Promise<LiveDotUsd> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    if (p.url.startsWith('http')) return await readWith(httpCaller(p.url, controller.signal), p.name)
    const ws = await wsCaller(p.url, controller.signal)
    try {
      return await readWith(ws.call, p.name)
    } finally {
      ws.close()
    }
  } finally {
    clearTimeout(timer)
  }
}

export function readDotUsdCirculation(): Promise<LiveDotUsd> {
  return Promise.any(
    PROVIDERS.map((p) =>
      readFrom(p).then((r) => {
        if (!(r.circulation > 0)) throw new Error('implausible value')
        return r
      }),
    ),
  )
}

export function useLiveDotUsd(enabled: boolean): { reading: LiveDotUsd | null; failed: boolean } {
  const [reading, setReading] = useState<LiveDotUsd | null>(null)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    if (!enabled) return
    let alive = true
    const tick = () => {
      if (busy.current || document.visibilityState !== 'visible') return
      busy.current = true
      readDotUsdCirculation()
        .then((r) => {
          if (!alive) return
          setReading(r)
          setFailed(false)
        })
        .catch(() => alive && setFailed(true))
        .finally(() => {
          busy.current = false
        })
    }
    tick()
    const timer = setInterval(tick, REFRESH_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [enabled])

  return { reading, failed }
}
