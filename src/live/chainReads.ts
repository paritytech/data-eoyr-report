export type NowChain = 'relay' | 'hub' | 'coretime' | 'bridge' | 'collectives' | 'people' | 'bulletin'

export interface ChainNowValues {
  relay: {
    validators: number
    cores: number
    coresHeld: number
    chainsHolding: number
    backed: number
  }
  hub: {
    validators: number
    nominators: number
    era: number
    staked: number
    issuance: number
    referenda: number
  }
  coretime: {
    coresSold: number
    coresOffered: number
    price: number
    phase: 'renewals' | 'leadin' | 'open'
    periodStarts: number
    cores: number
    reserved: number
  }
  bridge: {
    ethereumSlot: number
    ethereumAt: number
    kusamaVerified: number
    kusamaHead: number | null
  }
  collectives: {
    members: number
    rankThree: number
    referenda: number
    deciding: number
    salaryCycle: number
  }
  people: {
    registrars: number
  }
  bulletin: {
    retentionBlocks: number
  }
}

export interface ChainReading<C extends NowChain = NowChain> {
  block: number
  at: number
  values: ChainNowValues[C]
}

export const ENDPOINTS: Record<NowChain | 'kusama', readonly string[]> = {
  relay: ['wss://rpc.polkadot.io', 'wss://polkadot-rpc.n.dwellir.com', 'wss://rpc-polkadot.stakeworld.io', 'wss://polkadot.api.onfinality.io/public-ws'],
  hub: ['wss://polkadot-asset-hub-rpc.polkadot.io', 'wss://asset-hub-polkadot-rpc.n.dwellir.com', 'wss://rpc-asset-hub-polkadot.stakeworld.io', 'wss://rpc-asset-hub-polkadot.luckyfriday.io'],
  coretime: ['wss://polkadot-coretime-rpc.polkadot.io', 'wss://coretime-polkadot-rpc.n.dwellir.com', 'wss://rpc-coretime-polkadot.stakeworld.io', 'wss://coretime-polkadot.api.onfinality.io/public-ws'],
  bridge: ['wss://polkadot-bridge-hub-rpc.polkadot.io', 'wss://bridge-hub-polkadot-rpc.n.dwellir.com', 'wss://rpc-bridge-hub-polkadot.stakeworld.io', 'wss://bridgehub-polkadot.api.onfinality.io/public-ws'],
  collectives: ['wss://polkadot-collectives-rpc.polkadot.io', 'wss://collectives-polkadot-rpc.n.dwellir.com', 'wss://rpc-collectives-polkadot.stakeworld.io', 'wss://collectives.api.onfinality.io/public-ws'],
  people: ['wss://polkadot-people-rpc.polkadot.io', 'wss://people-polkadot-rpc.n.dwellir.com', 'wss://rpc-people-polkadot.stakeworld.io', 'wss://rpc-people-polkadot.luckyfriday.io'],
  bulletin: ['wss://bulletin-rpc.polkadot.io', 'wss://rpc-bulletin.luckyfriday.io'],
  kusama: ['wss://kusama-rpc.polkadot.io', 'wss://kusama-rpc.n.dwellir.com', 'wss://rpc-kusama.stakeworld.io'],
}

const TIMEOUT_MS = 8_000
const STAGGER_MS = 2_500

export type Call = (method: string, params: unknown[]) => Promise<unknown>

function open(url: string, signal: AbortSignal): Promise<{ call: Call; close: () => void }> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('aborted'))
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
    ws.onclose = () => fail(new Error('websocket closed'))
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

async function attempt<T>(url: string, read: (call: Call) => Promise<T>, outer: AbortSignal): Promise<T> {
  const controller = new AbortController()
  const stop = () => controller.abort()
  outer.addEventListener('abort', stop)
  const timer = setTimeout(stop, TIMEOUT_MS)
  try {
    const ws = await open(url, controller.signal)
    try {
      return await read(ws.call)
    } finally {
      ws.close()
    }
  } finally {
    clearTimeout(timer)
    outer.removeEventListener('abort', stop)
  }
}

export function onChain<T>(chain: NowChain | 'kusama', read: (call: Call) => Promise<T>): Promise<T> {
  const urls = ENDPOINTS[chain]
  return new Promise((resolve, reject) => {
    const all = new AbortController()
    let [started, failed, settled] = [0, 0, false]
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = () => {
      clearTimeout(timer)
      if (settled || started >= urls.length) return
      const url = urls[started++]
      timer = setTimeout(next, STAGGER_MS)
      attempt(url, read, all.signal).then(
        (value) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(value)
          all.abort()
        },
        () => {
          if (settled) return
          failed++
          if (failed === urls.length) {
            settled = true
            reject(new Error(`no ${chain} node answered`))
          } else if (failed === started) next()
        },
      )
    }
    next()
  })
}

const U64 = (1n << 64n) - 1n
const [P1, P2, P3, P4, P5] = [11400714785074694791n, 14029467366897019727n, 1609587929392839161n, 9650029242287828579n, 2870177450012600261n]
const rotl = (x: bigint, r: bigint) => ((x << r) | (x >> (64n - r))) & U64
const round = (acc: bigint, input: bigint) => (rotl((acc + input * P2) & U64, 31n) * P1) & U64

function xxh64(data: Uint8Array, seed: bigint): bigint {
  const n = data.length
  const word = (i: number, bytes: number) => {
    let v = 0n
    for (let k = bytes - 1; k >= 0; k--) v = (v << 8n) | BigInt(data[i + k])
    return v
  }
  let p = 0
  let h: bigint
  if (n >= 32) {
    let [v1, v2, v3, v4] = [(seed + P1 + P2) & U64, (seed + P2) & U64, seed, (seed - P1) & U64]
    for (; p + 32 <= n; p += 32) {
      v1 = round(v1, word(p, 8))
      v2 = round(v2, word(p + 8, 8))
      v3 = round(v3, word(p + 16, 8))
      v4 = round(v4, word(p + 24, 8))
    }
    h = (rotl(v1, 1n) + rotl(v2, 7n) + rotl(v3, 12n) + rotl(v4, 18n)) & U64
    for (const v of [v1, v2, v3, v4]) h = ((h ^ round(0n, v)) * P1 + P4) & U64
  } else h = (seed + P5) & U64
  h = (h + BigInt(n)) & U64
  for (; p + 8 <= n; p += 8) h = (rotl(h ^ round(0n, word(p, 8)), 27n) * P1 + P4) & U64
  if (p + 4 <= n) {
    h = (rotl(h ^ ((word(p, 4) * P1) & U64), 23n) * P2 + P3) & U64
    p += 4
  }
  for (; p < n; p++) h = (rotl(h ^ ((BigInt(data[p]) * P5) & U64), 11n) * P1) & U64
  h ^= h >> 33n
  h = (h * P2) & U64
  h ^= h >> 29n
  h = (h * P3) & U64
  h ^= h >> 32n
  return h
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const le64 = (h: bigint) => hex(Uint8Array.from({ length: 8 }, (_, i) => Number((h >> BigInt(8 * i)) & 0xffn)))
const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const twox128 = (s: string) => le64(xxh64(ascii(s), 0n)) + le64(xxh64(ascii(s), 1n))
const twox64Concat = (key: Uint8Array) => le64(xxh64(key, 0n)) + hex(key)
const leBytes = (n: number, bytes: number) => Uint8Array.from({ length: bytes }, (_, i) => (n >>> (8 * i)) & 0xff)

export const storageKey = (pallet: string, item: string, mapKey = '') => `0x${twox128(pallet)}${twox128(item)}${mapKey}`

class Bytes {
  private readonly b: Uint8Array
  at = 0
  constructor(value: string | null | undefined, what: string) {
    if (!value) throw new Error(`${what}: no value`)
    const s = value.startsWith('0x') ? value.slice(2) : value
    this.b = Uint8Array.from({ length: s.length / 2 }, (_, i) => parseInt(s.slice(2 * i, 2 * i + 2), 16))
  }
  private take(n: number) {
    if (this.at + n > this.b.length) throw new Error('value too short')
    this.at += n
    return this.b.subarray(this.at - n, this.at)
  }
  skip(n: number) {
    this.take(n)
    return this
  }
  big(bytes: number) {
    let v = 0n
    const t = this.take(bytes)
    for (let i = bytes - 1; i >= 0; i--) v = (v << 8n) | BigInt(t[i])
    return v
  }
  u8 = () => Number(this.big(1))
  u16 = () => Number(this.big(2))
  u32 = () => Number(this.big(4))
  compact() {
    const first = this.b[this.at]
    const mode = first & 3
    if (mode === 0) return this.u8() >> 2
    if (mode === 1) return this.u16() >> 2
    if (mode === 2) return this.u32() >>> 2
    this.skip(1)
    return Number(this.big((first >> 2) + 4))
  }
}

const dot = (planck: bigint) => Number(planck / 10_000_000_000n)

function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(`implausible ${what}`)
}

const TIMESTAMP_NOW = storageKey('Timestamp', 'Now')

interface Head {
  hash: string
  block: number
}

async function finalisedHead(call: Call): Promise<Head> {
  const hash = (await call('chain_getFinalizedHead', [])) as string
  const header = (await call('chain_getHeader', [hash])) as { number: string }
  const block = parseInt(header.number, 16)
  need(block > 0, 'block number')
  return { hash, block }
}

async function values(call: Call, keys: readonly string[], hash: string): Promise<(string | null)[]> {
  const sets = (await call('state_queryStorageAt', [keys, hash])) as { changes: [string, string | null][] }[]
  const found = new Map(sets[0]?.changes ?? [])
  return keys.map((k) => found.get(k) ?? null)
}

function timestamp(value: string | null) {
  const at = Number(new Bytes(value, 'Timestamp.Now').big(8))
  need(at > 1.7e12, 'timestamp')
  return at
}

type Reader<C extends NowChain> = (call: Call) => Promise<ChainReading<C>>

const RELAY_KEYS = [
  TIMESTAMP_NOW,
  storageKey('Session', 'Validators'),
  storageKey('ParaScheduler', 'ValidatorGroups'),
  storageKey('ParaScheduler', 'CoreDescriptors'),
  storageKey('ParaInherent', 'OnChainVotes'),
]

const readRelay: Reader<'relay'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, validatorSet, groups, descriptors, votes] = await values(call, RELAY_KEYS, hash)
  const validators = new Bytes(validatorSet, 'Session.Validators').compact()
  const cores = new Bytes(groups, 'ParaScheduler.ValidatorGroups').compact()

  const d = new Bytes(descriptors, 'ParaScheduler.CoreDescriptors')
  const chains = new Set<number>()
  let coresHeld = 0
  for (let n = d.compact(); n > 0; n--) {
    const core = d.u32()
    if (d.u8()) d.skip(8)
    let held = false
    if (d.u8()) {
      for (let a = d.compact(); a > 0; a--) {
        const kind = d.u8()
        need(kind <= 2, 'core assignment')
        if (kind === 2) {
          const chain = d.u32()
          if (core < cores) {
            held = true
            chains.add(chain)
          }
        }
        d.skip(4)
      }
      if (d.u8()) d.skip(4)
      d.skip(4)
    }
    if (held) coresHeld++
  }

  const backed = new Bytes(votes, 'ParaInherent.OnChainVotes').skip(4).compact()

  need(validators >= 100 && validators <= 2000, 'validator count')
  need(cores >= 10 && cores <= 1000, 'core count')
  need(coresHeld >= 1 && coresHeld <= cores && chains.size >= 1 && chains.size <= coresHeld, 'cores held')
  need(backed <= cores * 3, 'backed candidates')
  return { block, at: timestamp(now), values: { validators, cores, coresHeld, chainsHolding: chains.size, backed } }
}

const HUB_KEYS = [
  TIMESTAMP_NOW,
  storageKey('Staking', 'ValidatorCount'),
  storageKey('Staking', 'CounterForNominators'),
  storageKey('Staking', 'ActiveEra'),
  storageKey('Balances', 'TotalIssuance'),
  storageKey('Referenda', 'ReferendumCount'),
]

const readHub: Reader<'hub'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, count, nominatorCount, activeEra, total, referendumCount] = await values(call, HUB_KEYS, hash)
  const era = new Bytes(activeEra, 'Staking.ActiveEra').u32()
  const [stake] = await values(call, [storageKey('Staking', 'ErasTotalStake', twox64Concat(leBytes(era, 4)))], hash)
  const v = {
    validators: new Bytes(count, 'Staking.ValidatorCount').u32(),
    nominators: new Bytes(nominatorCount, 'Staking.CounterForNominators').u32(),
    era,
    staked: dot(new Bytes(stake, 'Staking.ErasTotalStake').big(16)),
    issuance: dot(new Bytes(total, 'Balances.TotalIssuance').big(16)),
    referenda: new Bytes(referendumCount, 'Referenda.ReferendumCount').u32(),
  }
  need(v.validators >= 100 && v.validators <= 2000, 'validator count')
  need(v.nominators >= 1000 && v.nominators < 1e6, 'nominator count')
  need(v.issuance > 1.5e9 && v.issuance < 3e9, 'total issuance')
  need(v.staked > 1e8 && v.staked < v.issuance, 'stake')
  need(v.referenda >= 1900 && v.referenda < 1e5, 'referendum count')
  return { block, at: timestamp(now), values: v }
}

const CORETIME_KEYS = [
  TIMESTAMP_NOW,
  storageKey('Broker', 'SaleInfo'),
  storageKey('Broker', 'Status'),
  storageKey('Broker', 'Reservations'),
  storageKey('ParachainSystem', 'LastRelayChainBlockNumber'),
]
const TIMESLICE_BLOCKS = 80
const RELAY_BLOCK_MS = 6_000

const readCoretime: Reader<'coretime'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, sale, status, reservations, relay] = await values(call, CORETIME_KEYS, hash)
  const at = timestamp(now)
  const s = new Bytes(sale, 'Broker.SaleInfo')
  const [saleStart, leadin, endPrice, regionBegin] = [s.u32(), s.u32(), s.big(16), s.u32()]
  s.skip(4 + 2)
  const coresOffered = s.u16()
  s.skip(2)
  if (s.u8()) s.skip(16)
  const coresSold = s.u16()
  const relayNow = new Bytes(relay, 'ParachainSystem.LastRelayChainBlockNumber').u32()
  const v = {
    coresSold,
    coresOffered,
    price: Number(endPrice / 100_000_000n) / 100,
    phase: (relayNow < saleStart ? 'renewals' : relayNow < saleStart + leadin ? 'leadin' : 'open') as 'renewals' | 'leadin' | 'open',
    periodStarts: at + (regionBegin * TIMESLICE_BLOCKS - relayNow) * RELAY_BLOCK_MS,
    cores: new Bytes(status, 'Broker.Status').u16(),
    reserved: new Bytes(reservations, 'Broker.Reservations').compact(),
  }
  need(v.cores >= 10 && v.cores <= 1000, 'core count')
  need(v.coresOffered >= 1 && v.coresOffered <= v.cores && v.coresSold <= v.coresOffered, 'cores sold')
  need(v.reserved <= v.cores, 'reservations')
  need(v.price > 0 && v.price < 1e6, 'price')
  need(Math.abs(v.periodStarts - at) < 60 * 86_400_000, 'period start')
  return { block, at, values: v }
}

const BRIDGE_KEYS = [TIMESTAMP_NOW, storageKey('EthereumBeaconClient', 'LatestFinalizedBlockRoot'), storageKey('BridgeKusamaGrandpa', 'BestFinalized')]
const BEACON_GENESIS_S = 1_606_824_023
const SLOT_S = 12

const readBridgeHub = async (call: Call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, root, kusama] = await values(call, BRIDGE_KEYS, hash)
  if (!root) throw new Error('no finalised Ethereum block')
  const [state] = await values(call, [storageKey('EthereumBeaconClient', 'FinalizedBeaconState', root.slice(2))], hash)
  const ethereumSlot = new Bytes(state, 'EthereumBeaconClient.FinalizedBeaconState').compact()
  const at = timestamp(now)
  const ethereumAt = (BEACON_GENESIS_S + ethereumSlot * SLOT_S) * 1000
  const kusamaVerified = new Bytes(kusama, 'BridgeKusamaGrandpa.BestFinalized').u32()
  need(ethereumAt < at + 60_000 && at - ethereumAt < 7 * 86_400_000, 'Ethereum slot')
  need(kusamaVerified > 3e7, 'Kusama block')
  return { block, at, values: { ethereumSlot, ethereumAt, kusamaVerified } }
}

const readBridge = async (): Promise<ChainReading<'bridge'>> => {
  const [hub, kusamaHead] = await Promise.all([
    onChain('bridge', readBridgeHub),
    onChain('kusama', async (call) => (await finalisedHead(call)).block).catch(() => null),
  ])
  const head = kusamaHead !== null && kusamaHead >= hub.values.kusamaVerified && kusamaHead - hub.values.kusamaVerified < 100_000 ? kusamaHead : null
  return { ...hub, values: { ...hub.values, kusamaHead: head } }
}

const u16Key = (n: number) => twox64Concat(leBytes(n, 2))
const COLLECTIVES_KEYS = [
  TIMESTAMP_NOW,
  storageKey('FellowshipCollective', 'MemberCount', u16Key(0)),
  storageKey('FellowshipCollective', 'MemberCount', u16Key(3)),
  storageKey('FellowshipReferenda', 'ReferendumCount'),
  storageKey('FellowshipSalary', 'Status'),
]
const FELLOWSHIP_DECIDING = storageKey('FellowshipReferenda', 'DecidingCount')

const readCollectives: Reader<'collectives'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [[now, all, ranked, referendumCount, salary], tracks] = await Promise.all([
    values(call, COLLECTIVES_KEYS, hash),
    call('state_getKeysPaged', [FELLOWSHIP_DECIDING, 100, null, hash]) as Promise<string[]>,
  ])
  const counts = tracks.length ? await values(call, tracks, hash) : []
  const v = {
    members: new Bytes(all, 'FellowshipCollective.MemberCount').u32(),
    rankThree: new Bytes(ranked, 'FellowshipCollective.MemberCount').u32(),
    referenda: new Bytes(referendumCount, 'FellowshipReferenda.ReferendumCount').u32(),
    deciding: counts.reduce((sum, c) => sum + (c ? new Bytes(c, 'FellowshipReferenda.DecidingCount').u32() : 0), 0),
    salaryCycle: new Bytes(salary, 'FellowshipSalary.Status').u32(),
  }
  need(v.members >= 10 && v.members < 10_000 && v.rankThree >= 1 && v.rankThree <= v.members, 'member count')
  need(v.referenda >= 700 && v.referenda < 1e5 && v.deciding <= 500, 'referendum count')
  need(v.salaryCycle >= 33 && v.salaryCycle < 1000, 'salary cycle')
  return { block, at: timestamp(now), values: v }
}

const PEOPLE_KEYS = [TIMESTAMP_NOW, storageKey('Identity', 'Registrars')]

const readPeople: Reader<'people'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, list] = await values(call, PEOPLE_KEYS, hash)
  const r = new Bytes(list, 'Identity.Registrars')
  let registrars = 0
  for (let places = r.compact(); places > 0; places--) {
    if (r.u8() === 1) {
      registrars++
      r.skip(32 + 16 + 8)
    }
  }
  need(registrars >= 1 && registrars < 100, 'registrars')
  return { block, at: timestamp(now), values: { registrars } }
}

const BULLETIN_KEYS = [TIMESTAMP_NOW, storageKey('TransactionStorage', 'RetentionPeriod')]

const readBulletin: Reader<'bulletin'> = async (call) => {
  const { hash, block } = await finalisedHead(call)
  const [now, retention] = await values(call, BULLETIN_KEYS, hash)
  const retentionBlocks = new Bytes(retention, 'TransactionStorage.RetentionPeriod').u32()
  need(retentionBlocks >= 14_400 && retentionBlocks < 14_400 * 3660, 'retention period')
  return { block, at: timestamp(now), values: { retentionBlocks } }
}

const READERS: { [C in NowChain]: () => Promise<ChainReading<C>> } = {
  relay: () => onChain('relay', readRelay),
  hub: () => onChain('hub', readHub),
  coretime: () => onChain('coretime', readCoretime),
  bridge: readBridge,
  collectives: () => onChain('collectives', readCollectives),
  people: () => onChain('people', readPeople),
  bulletin: () => onChain('bulletin', readBulletin),
}

export function readChainNow<C extends NowChain>(chain: C): Promise<ChainReading<C>> {
  return READERS[chain]()
}
