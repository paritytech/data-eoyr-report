import type { Stacked } from './network2026'

export const CORETIME_SALES: readonly Stacked[] = [
  { label: '10 Jan', value: 26, part: 17 },
  { label: '7 Feb', value: 31, part: 12 },
  { label: '8 Mar', value: 42, part: 2 },
  { label: '5 Apr', value: 31, part: 0 },
  { label: '3 May', value: 27, part: 18 },
  { label: '31 May', value: 35, part: 1 },
  { label: '28 Jun', value: 36, part: 4 },
  { label: '26 Jul', value: 37, part: 0 },
  { label: '23 Aug', value: 35, part: 1 },
  { label: '20 Sep', value: 36, part: 2 },
  { label: '18 Oct', value: 37, part: 2 },
  { label: '15 Nov', value: 37, part: 0 },
]

export const CORETIME_COMPARED: Record<string, readonly [number, number]> = {
  coretime_sales: [12, 12],
  renewals: [199, 410],
  purchases: [100, 59],
  coretime_dot: [9261, 7119],
}
