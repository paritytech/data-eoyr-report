export type Framing = 'mainnet' | 'testnet' | 'design' | 'summit' | 'github'

export const FRAMING_LABEL: Record<Framing, string> = {
  mainnet: 'Polkadot mainnet',
  testnet: 'Testnet',
  design: 'By design',
  summit: 'Web3 Summit test networks',
  github: 'GitHub, public repos',
}

export interface Stat {
  value: number | null
  prefix?: string
  suffix?: string
  decimals?: number
  label: string
  framing: Framing
  live?: 'dotusd-circulation'
  liveLabel?: string
}

export interface Chapter {
  id: string
  nav: string
  kicker: string
  h: string
  hi: string
  body: string
  prose?: string[]
  link?: string
  stats?: Stat[]
  prelude?: { line: string; then?: string }
}

export const HERO = {
  kicker: 'Parity Data · End of year report',
  year: '2026',
}

export type ChainId = 'relay' | 'hub' | 'coretime' | 'bridge' | 'collectives' | 'people' | 'bulletin'

export interface Chain {
  id: ChainId
  name: string
  role: string
}

export const CHAINS: Chain[] = [
  { id: 'relay', name: 'Relay', role: 'The relay chain produces and finalises the network’s blocks and checks the blocks of every chain it secures.' },
  { id: 'hub', name: 'Polkadot Hub', role: 'Polkadot Hub is the chain where people hold DOT and other assets, stake, vote and deploy smart contracts.' },
  { id: 'coretime', name: 'Coretime', role: 'The Coretime chain sells the relay chain’s validation capacity in units called cores and tells the relay chain which chain uses each core.' },
  { id: 'bridge', name: 'Bridge Hub', role: 'Bridge Hub connects Polkadot to Ethereum and Kusama through bridges in which each side checks the other’s consensus itself.' },
  { id: 'collectives', name: 'Collectives', role: 'The Collectives chain is home to the Polkadot Technical Fellowship, the body that maintains the runtimes of Polkadot and its system chains and is organised on chain.' },
  { id: 'people', name: 'People', role: 'The People chain holds accounts’ public identities and the modules for proof of personhood.' },
  { id: 'bulletin', name: 'Bulletin', role: 'The Bulletin chain stores files for applications for a limited period. Each file is found by the hash of its contents.' },
]

export interface IntroBeat {
  text: string
  more?: string
  focus: 'all' | 'relay' | 'around'
}

export const CHAIN_INTRO: readonly IntroBeat[] = [
  { focus: 'all', text: 'Polkadot is a network of blockchains with shared security.' },
  { focus: 'relay', text: 'At its centre, the relay chain provides that security to every chain around it.' },
  { focus: 'around', text: 'Each system chain does one job. Any team can build its own chain and be secured the same way.', more: 'The outer ring represents parachains.' },
  { focus: 'all', text: 'In 2026, the relay chain kept its six\u2060-\u2060second heartbeat 99.7% of the time.' },
]

export const CHAIN_STATEMENT = 'Polkadot is a network of blockchains secured by a single set of validators.'

export const CHAIN_YEAR = {
  title: 'The network in 2026',
  role: 'Transactions, core renewals and approved Fellowship referenda rose, less DOT was issued and more was staked, while cross-chain messages, OpenGov referenda, treasury payouts and purchases of new cores fell.',
  note: '1 January to 30 November of each year. Cores are counted over the 12 sales opened in that period. Sources: data.parity.io and, for the Fellowship, the Collectives chain.',
  whole: 'All chains secured by Polkadot',
}

export interface ChainChange {
  when: string
  what: string
  href: string
  source: string
  more?: readonly { href: string; source: string }[]
  inFigures?: boolean
}

export interface ChainPartCopy {
  id: string
  title: string
  text: readonly string[]
}

export interface ChainCopy {
  why: readonly string[]
  status?: string
  parts?: readonly ChainPartCopy[]
  changes: readonly ChainChange[]
}

const ref = (n: number) => `https://polkadot.subsquare.io/referenda/${n}`
const fellowship = (n: number) => `https://collectives.subsquare.io/fellowship/referenda/${n}`

export const CHAIN_COPY: Record<ChainId, ChainCopy> = {
  relay: {
    why: [
      'Every validator runs the relay chain in full. So the less the relay chain does, the more time validators have to check other chains’ blocks.',
      'For that reason, balances, staking and governance moved from the relay chain to Polkadot Hub in November 2025.',
    ],
    changes: [
      { when: '27 July', what: 'Validators can no longer register their keys on the relay chain; they do it on Polkadot Hub, which passes them on.', href: ref(1924), source: 'Referendum 1924' },
      { when: '11 to 26 November', what: 'The number of active validators was cut from 600 to 320 in three steps: 500 on 11 November, 400 on 19 November and 320 on 26 November.', href: ref(1966), source: 'Referendum 1966', more: [{ href: ref(1969), source: 'Referendum 1969' }, { href: ref(1972), source: 'Referendum 1972' }] },
      { when: '23 November', what: 'The relay chain’s unused code for electing validators was removed. Elections have run on Polkadot Hub since November 2025.', href: ref(1973), source: 'Referendum 1973' },
      { when: '25 November', what: 'The number of cores was capped at 80 for now. Validators check blocks in groups of four, so 320 validators make 80 groups, one for each core.', href: ref(1972), source: 'Referendum 1972' },
    ],
  },
  hub: {
    why: [
      'Polkadot Hub is where DOT is held, staked and used to vote. All three moved here from the relay chain in November 2025. Assets and smart contracts run on the same chain.',
      'On 27 January, smart contracts became available and blocks began to arrive every two seconds instead of six. Since June, newly issued DOT has been paid out from a fund there, the [Dynamic Allocation Pool](https://www.parity.io/blog/refining-polkadots-economic-architecture-issuance-DOT-DAP-and-network-adjustments), which also receives penalties taken from validators. Since November it has also received coretime revenue and DOT that the relay chain and other system chains used to burn.',
    ],
    parts: [
      {
        id: 'hub-staking',
        title: 'Staking',
        text: [
          'Polkadot is secured by DOT that holders stake to back its validators. At the end of November, 902.2 million DOT was staked, just over half of all DOT, up from 825.9 million a year earlier. Fewer accounts staked than a year earlier: about 28,000 backed validators directly and about 32,800 through staking pools.',
          'From 6 July, nominators no longer risked losing part of their stake when a validator they backed misbehaved. They could also withdraw staked DOT after about two days instead of 28.',
        ],
      },
      {
        id: 'hub-governance',
        title: 'Governance and treasury',
        text: [
          'DOT holders decide changes to Polkadot by voting in public referenda on Polkadot Hub. In 2026, 159 referenda were decided, against 443 in the same months of 2025. Of these, 85 were approved.',
          'The treasury spends only what referenda approve. It paid out $5.9 million in 2026, against $79.9 million in the same months of 2025, each valued at the time of payment.',
        ],
      },
      {
        id: 'hub-contracts',
        title: 'Contracts and dotUSD',
        text: [
          'Developers can deploy contracts written in Solidity, the language used on Ethereum, straight to Polkadot Hub, without running a chain of their own. At the end of November it held 557 contracts.',
          'dotUSD, a stablecoin on Polkadot Hub, was issued on 8 October after Referendum 1944 was approved with 98.49% of votes in favour. At the end of November, 4.2 million dotUSD was in circulation.',
        ],
      },
    ],
    changes: [
      { when: '27 January', what: 'Smart contracts became available and Polkadot Hub began to produce a block every two seconds instead of every six.', href: ref(1828), source: 'Referendum 1828' },
      { when: '27 January', what: 'Submitting a referendum began to cost 10 DOT instead of one. Referenda that nobody backed now expired after three days instead of 14 and fewer spending referenda could run at once.', href: ref(1828), source: 'Referendum 1828' },
      { when: '14 March', what: 'The first scheduled cut in DOT issuance took effect: annual issuance fell from about 120 million DOT to about 55 million.', href: ref(1828), source: 'Referendum 1828' },
      { when: '29 June', what: 'The Dynamic Allocation Pool’s budget for newly issued DOT changed to 45.2% to stakers, 22.6% to validators for the stake they put up themselves and 32.2% kept in reserve, from 85% to stakers and 15% in reserve. Validators’ commission was set to 0%.', href: ref(1909), source: 'Referendum 1909' },
      { when: '6 July', what: 'Nominators could no longer be slashed and their wait to withdraw staked DOT fell from 28 days to about two.', href: ref(1910), source: 'Referendum 1910' },
      { when: '8 October', what: 'dotUSD was created after Referendum 1944 was approved.', href: ref(1944), source: 'Referendum 1944' },
    ],
  },
  coretime: {
    why: [
      'Until 2024, a team that wanted its own chain on Polkadot had to win a slot auction. Winning could mean locking up millions of DOT for up to two years, usually lent by DOT holders through a crowdloan. Coretime replaced the auctions.',
      'Now a team registers its chain and buys only the time it needs: a whole core for 28 days, part of a core or single blocks on demand. The same validators check its blocks as everyone else’s and the relay chain finalises them.',
    ],
    changes: [
      { when: '27 January', what: 'Two more cores were reserved for Polkadot Hub, three in all, so it could produce a block every two seconds.', href: ref(1828), source: 'Referendum 1828' },
      { when: '6 May', what: 'A core was reserved for the new Bulletin chain and two more for the People chain.', href: ref(1886), source: 'Referendum 1886' },
      { when: '14 November', what: 'Coretime revenue first reached the Dynamic Allocation Pool on Polkadot Hub. Until then it had been burned, that is, removed from supply for good.', href: ref(1960), source: 'Referendum 1960' },
      { when: '25 November', what: 'With 320 validators, the relay chain can support 80 cores, down from 100.', href: ref(1972), source: 'Referendum 1972' },
    ],
  },
  bridge: {
    why: [
      'A bridge moves assets and messages between networks that do not share validators. Many bridges depend on a small group of key holders to confirm each transfer. The bridges on Bridge Hub do not: each side checks the other network’s blocks itself, using a light client.',
      'Snowbridge, the bridge to Ethereum, has no token of its own. It is funded and upgraded through referenda.',
    ],
    changes: [
      { when: '10 April', what: 'An upgrade to Snowbridge’s contract on Ethereum cut the time needed to prove Polkadot’s blocks to Ethereum from about 30 minutes to one or two minutes.', href: ref(1869), source: 'Referendum 1869' },
      { when: '13 May', what: 'Snowbridge’s running costs were funded to April 2027 and its bug bounty was renewed for a year.', href: ref(1881), source: 'Referendum 1881', more: [{ href: ref(1882), source: 'Referendum 1882' }] },
      { when: '9 November', what: 'The contract was upgraded again to strengthen its security, following findings from the bug bounty.', href: ref(1964), source: 'Referendum 1964' },
    ],
  },
  collectives: {
    why: [
      'Each member of the Fellowship holds a rank, recorded on chain. Up to rank VI, their peers must confirm it again every three to six months. The code they look after includes the runtimes, the rules each chain runs by.',
      'The Fellowship cannot change the network on its own. It can fast-track an urgent proposal, but DOT holders still vote on it. Proposals fast-tracked in 2026 included adding the Bulletin chain and the three steps that cut the validator set to 320.',
    ],
    changes: [
      { when: '21 April', what: 'Kusama’s system chains began to recognise the authority of the Polkadot Technical Fellowship.', href: 'https://kusama.subsquare.io/referenda/644', source: 'Kusama referendum 644' },
      { when: '8 July', what: 'Fellowship salaries switched from USDT to HOLLAR, a stablecoin, from the salary cycle that began that day.', href: fellowship(568), source: 'Fellowship referendum 568' },
      { when: '11 October', what: 'New rules for keeping a rank and being paid a salary were approved.', href: fellowship(636), source: 'Fellowship referendum 636' },
    ],
  },
  people: {
    why: [
      'An account can publish an identity on the People chain: a name and contact details such as an email address or a website. Registrars check those details and record the result on chain, so anyone can see whether an identity has been verified.',
    ],
    changes: [
      { when: '6 May', what: 'The People chain began to produce a block every two seconds. Until 30 April it had produced one every 12.', href: ref(1886), source: 'Referendum 1886' },
      { when: '10 September', what: 'The proof-of-personhood modules and the allowances for messaging and storage were added.', href: ref(1942), source: 'Referendum 1942', },
      { when: '2 November', what: 'A first, device-level check was switched on. Approved services can now mark an account as coming from a verified copy of an app on a phone.', href: ref(1958), source: 'Referendum 1958', },
      { when: '23 November', what: 'The number of accounts with this device-level check was capped at 10,000.', href: ref(1973), source: 'Referendum 1973', },
    ],
  },
  bulletin: {
    why: [
      'The chain records each file, while its collators store the data itself and must keep proving they still hold it.',
      'Anyone can fetch a file by its identifier and check that the data matches. Storing a file needs permission, granted by governance or through the People chain.',
    ],
    changes: [
      { when: '6 May', what: 'The Bulletin chain was added as a system chain.', href: ref(1886), source: 'Referendum 1886' },
      { when: '1 September', what: 'Accounts with permission could begin storing files.', href: ref(1938), source: 'Referendum 1938' },
      { when: '10 September', what: 'The People chain became able to give accounts permission to store files on the Bulletin chain.', href: ref(1942), source: 'Referendum 1942' },
    ],
  },
}

export const CHAIN_FIT: {
  title: string
  lede: string
  steps: readonly { what: string; where: string; text: string }[]
} = {
  title: 'Building blocks for applications',
  lede: 'Taken together, the four components describe how an application on Polkadot can work.',
  steps: [
    { what: 'Files', where: 'Bulletin chain', text: 'An app’s files, stored and found by the hash of their contents.' },
    { what: 'Names', where: 'Polkadot Hub', text: 'A .dot name that points to those files, so anyone can fetch and check them.' },
    { what: 'Messages', where: 'People chain', text: 'Designed to carry short messages between users, through the Statement Store.' },

    { what: 'Personhood', where: 'People chain', text: 'Designed to let an app limit a feature to distinct people, while seeing only an alias.' },
  ],
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    nav: 'Intro',
    kicker: 'Intro',
    h: 'A network',
    hi: 'ready to build on',
    body: CHAIN_INTRO[0].text,
  },
  {
    id: 'chains',
    nav: 'The network',
    kicker: 'The network',
    h: 'The network',
    hi: 'chain by chain',
    body: CHAIN_STATEMENT,
  },
  {
    id: 'summit',
    nav: 'Summit',
    kicker: 'In public',
    link: 'Before they reached Polkadot, three of those components were tested together in public.',
    h: 'The Web3 Summit,',
    hi: 'a live test',
    body: 'In June 2026, pre-release Polkadot software was tested by about 1,000 attendees on dedicated test networks at the **[Web3 Summit](https://web3summit.com/)** in Berlin. The busiest block on the test People chain used **21.5% of its compute budget**.',
    prose: [
      'Three chains were set up for the event on 18 and 19 June, mirroring Polkadot’s system chains: a People chain for accounts and transfers; an Asset Hub, the counterpart of Polkadot Hub, for names and smart contracts; a Bulletin chain for data storage.',
      "The test People chain processed 44,156 transactions over the two days, of which 45 failed. An average block used 0.6% of its compute budget and 99% of blocks used 13.9% or less, indicating the chain could have carried several times the event’s peak load.",
    ],
    stats: [
      {
        value: 21.5,
        decimals: 1,
        suffix: '%',
        label: 'of a block’s compute budget used in the busiest block on the test People chain, on 18 June',
        framing: 'summit',
      },
    ],
  },
  {
    id: 'open',
    nav: 'Open source',
    kicker: 'Development',
    link: 'The software behind the network and its new components is developed in public.',
    h: 'Open-source',
    hi: 'development',
    prelude: { line: 'Most of the software you use is a black box.', then: 'The software that runs Polkadot is open source.' },
    body: 'In 2026, **262 people** made 13,156 commits to 166 public repositories of the paritytech organisation on GitHub, where much of Polkadot’s software is developed.',
    prose: [
      'The repository with the most commits is polkadot-sdk, the codebase from which the relay chain, the system chains and most other chains on Polkadot are built. It received 1,128 commits from 123 people in 2026 and four stable releases were published.',
      'Other repositories hold the Solidity compiler and the virtual machine used by smart contracts on Polkadot Hub, the Bulletin chain, the DotNS contracts and the cryptographic libraries used for proof of personhood. Another holds smoldot, a client that verifies a chain without running a full node.',
      'The runtimes of Polkadot and its system chains, the code that defines each chain’s rules, are maintained in a separate repository by the Polkadot Technical Fellowship, where 39 people contributed in 2026.',
    ],
    stats: [
      {
        value: 13156,
        label: 'commits in 2026, excluding automated accounts, across 166 public repositories',
        framing: 'github',
      },
      {
        value: 262,
        label: 'people who made at least one commit in 2026',
        framing: 'github',
      },
      {
        value: 9655,
        label: 'pull requests merged in 2026',
        framing: 'github',
      },
      {
        value: 4,
        label: 'stable releases of polkadot-sdk in 2026',
        framing: 'github',
      },
    ],
  },
  {
    id: 'end',
    nav: '',
    kicker: HERO.kicker,
    h: '',
    hi: HERO.year,
    body: '',
  },
]
