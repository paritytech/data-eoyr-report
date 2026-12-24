import type { ChainReading, NowChain } from '../live/chainReads'

export const CHAIN_NOW_DATE = '2026-12-09'

export const CHAIN_NOW_SNAPSHOT: { readonly [C in NowChain]: ChainReading<C> } = {
  relay: {
    block: 34236596,
    at: 1796841522000,
    values: {
      validators: 320,
      cores: 80,
      coresHeld: 49,
      chainsHolding: 28,
      backed: 37,
    },
  },
  hub: {
    block: 24191743,
    at: 1796841480000,
    values: {
      validators: 320,
      nominators: 27898,
      era: 2379,
      staked: 908510170,
      issuance: 1715935956,
      referenda: 1979,
    },
  },
  coretime: {
    block: 5672678,
    at: 1796841510000,
    values: {
      coresSold: 37,
      coresOffered: 69,
      price: 10,
      phase: 'open',
      periodStarts: 1797190746000,
      cores: 80,
      reserved: 11,
    },
  },
  bridge: {
    block: 9128670,
    at: 1796841504000,
    values: {
      ethereumSlot: 15834720,
      ethereumAt: 1796840663000,
      kusamaVerified: 36445534,
      kusamaHead: 36445544,
    },
  },
  collectives: {
    block: 10299004,
    at: 1796841510000,
    values: {
      members: 101,
      rankThree: 32,
      referenda: 704,
      deciding: 9,
      salaryCycle: 33,
    },
  },
  people: {
    block: 13347677,
    at: 1796841480000,
    values: {
      registrars: 7,
    },
  },
  bulletin: {
    block: 3036499,
    at: 1796841504000,
    values: {
      retentionBlocks: 201600,
    },
  },
}

