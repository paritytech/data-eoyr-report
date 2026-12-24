export interface SummitChain {
  chain: string
  blocks: number
  transactions: number
  failed: number
  capacity: { average: number; p99: number; busiest: number }
}

export const SUMMIT_CHAINS: readonly SummitChain[] = [
  { chain: 'People chain', blocks: 77101, transactions: 44156, failed: 45, capacity: { average: 0.578, p99: 13.86, busiest: 21.462 } },
  { chain: 'Asset Hub', blocks: 77062, transactions: 7170, failed: 177, capacity: { average: 0.169, p99: 5.083, busiest: 16.963 } },
  { chain: 'Bulletin chain', blocks: 25754, transactions: 3894, failed: 0, capacity: { average: 0.049, p99: 0.921, busiest: 1.938 } },
]

