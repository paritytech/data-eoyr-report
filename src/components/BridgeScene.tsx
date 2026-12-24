import { ChainMark } from './ChainMap'
import { FlowPlayer, type FlowConfig } from './FlowPlayer'

const HUB = 'var(--eo-chain-hub)'
const BRIDGE = 'var(--eo-chain-bridge)'
const ETH = '#7b93f2'

const BRIDGE_FLOW: FlowConfig = {
  nodes: [
    { id: 'hub', name: 'Polkadot Hub', role: 'Where transfers start and end', color: HUB, icon: (s) => <ChainMark id="hub" size={s * 0.56} /> },
    { id: 'bridge', name: 'Bridge Hub', role: 'Polkadot’s chain for bridges', color: BRIDGE, icon: (s) => <ChainMark id="bridge" size={s * 0.56} /> },
    {
      id: 'eth',
      name: 'Ethereum',
      role: 'Snowbridge’s contracts',
      color: ETH,
      icon: (s) => (
        <svg aria-hidden width={s * 0.36} height={s * 0.58} viewBox="0 0 256 417" fill="none">
          <path d="M127.96 0L125.16 9.5V285.17L127.96 287.96L255.92 212.32L127.96 0Z" fill={ETH} />
          <path d="M127.96 0L0 212.32L127.96 287.96V154.16V0Z" fill={ETH} fillOpacity="0.75" />
          <path d="M127.96 312.19L126.38 314.12V412.31L127.96 416.92L256 236.59L127.96 312.19Z" fill={ETH} />
          <path d="M127.96 416.92V312.19L0 236.59L127.96 416.92Z" fill={ETH} fillOpacity="0.75" />
        </svg>
      ),
    },
  ],
  links: [
    { a: 'hub', b: 'bridge', color: BRIDGE, label: 'XCM' },
    { a: 'bridge', b: 'eth', color: ETH, label: 'Snowbridge' },
  ],
  beats: [
    { part: 'to', leg: { from: 'hub', to: 'bridge', back: false, color: BRIDGE }, say: 'A transfer to Ethereum is made on Polkadot Hub. It goes to Bridge Hub as an XCM message, through the relay chain.', ms: 4200 },
    { part: 'to', leg: { from: 'bridge', to: 'eth', back: false, color: ETH }, say: 'A relayer carries it across Snowbridge to Ethereum.', ms: 3400 },
    { part: 'to', tag: { on: 'eth', text: 'Checked by a light client of Polkadot', color: HUB }, say: 'Snowbridge’s contracts on Ethereum check it against Polkadot’s blocks, with a light client of Polkadot.', ms: 4400 },
    { part: 'from', leg: { from: 'eth', to: 'bridge', back: true, color: ETH }, say: 'Now the other way, a separate transfer from Ethereum to Polkadot Hub. Once its Ethereum block is final, a relayer carries it across Snowbridge.', ms: 4600 },
    { part: 'from', tag: { on: 'bridge', text: 'Checked by a light client of Ethereum', color: ETH }, say: 'Bridge Hub checks it against Ethereum’s blocks, with a light client of Ethereum.', ms: 4400 },
    { part: 'from', leg: { from: 'bridge', to: 'hub', back: true, color: HUB }, say: 'Bridge Hub passes it to Polkadot Hub as an XCM message.', ms: 3400 },
    { part: 'end', say: 'No group of key holders sits in between. Each side checks the other’s blocks itself.', ms: 4200 },
  ],
  groups: [
    ['to', 'To Ethereum'],
    ['from', 'From Ethereum'],
    ['end', ''],
  ],
  ariaLabel:
    "Polkadot Hub, Bridge Hub and Ethereum, joined by beams; the stretch from Bridge Hub to Ethereum is Snowbridge. A transfer to Ethereum goes from Polkadot Hub to Bridge Hub, then across Snowbridge, where Snowbridge's contracts on Ethereum check it with a light client of Polkadot. A separate transfer from Ethereum crosses once its block is final, and Bridge Hub checks it with a light client of Ethereum before passing it to Polkadot Hub. No group of key holders sits in between.",
}

export function BridgeScene() {
  return <FlowPlayer config={BRIDGE_FLOW} name="bridge" />
}
