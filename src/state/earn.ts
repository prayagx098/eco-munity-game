/**
 * Earning system for Eco-munity.
 * Tasks and sorting are continuous and task-driven so players can freely earn coins
 * anytime for projects, outfits, vehicles, and campus upgrades without artificial 24-hour locks.
 */
import { saveWallet, type Daily, type Wallet } from './shop'

export interface EcoJob {
  id: string
  label: string
  emoji: string
  /** the stats (from the store) that count towards it */
  stats: string[]
  target: number
  coins: number
}

export const ECO_JOBS: EcoJob[] = [
  { id: 'sort', label: 'Sort 8 litter items correctly', emoji: '♻️', stats: ['sorted'], target: 8, coins: 10 },
  { id: 'water', label: 'Water garden crops (2)', emoji: '💧', stats: ['watered'], target: 2, coins: 8 },
  { id: 'fix', label: 'Fix leaking taps or switch off lights (2)', emoji: '🔧', stats: ['tapsFixed', 'lightsOff'], target: 2, coins: 10 },
  { id: 'compost', label: 'Turn compost heaps (2)', emoji: '🪱', stats: ['turned'], target: 2, coins: 8 },
]

/** coins per correctly sorted item - uncapped continuous earning */
export const SORT_COIN = 1
export const QUIZ_COIN = 4
/** first time a project is built: coins by level */
export const PROJECT_COINS: Record<number, number> = { 1: 15, 2: 25, 3: 40 }

type Stats = Record<string, number>
interface Store {
  getState: () => { stats: Stats; wallet: Wallet; addCoins: (n: number, why: string, quiet?: boolean) => void }
  setState: (p: { wallet: Wallet }) => void
  subscribe: (fn: (s: { stats: Stats }) => void) => void
}

/** bounty progress and tiers (carries on from day to day) */
export function dailyOf(w: Wallet): Daily {
  return { prog: w.daily?.prog ?? {}, tiers: w.daily?.tiers ?? {} }
}

/** watch the player's stats and pay out eco jobs and per-item cleanup coins continuously */
export function initEarning(store: Store) {
  let prev: Stats = { ...store.getState().stats }
  store.subscribe((s) => {
    const cur = s.stats
    const delta = (k: string) => Math.max(0, (cur[k] ?? 0) - (prev[k] ?? 0))
    const gained = Object.keys(cur).some((k) => delta(k) > 0)
    const snapshot = { ...cur }
    if (!gained) {
      prev = snapshot
      return
    }
    const st = store.getState()
    const saved = dailyOf(st.wallet)
    const daily = { prog: { ...saved.prog }, tiers: { ...saved.tiers } }
    let pay = 0
    const notes: string[] = []

    // 1 coin for each litter item put in the right bin - uncapped continuous earning!
    const sorted = delta('sorted')
    if (sorted > 0) pay += sorted * SORT_COIN

    // Continuous repeatable Eco Bounties (no 24h day-locks)
    for (const job of ECO_JOBS) {
      const add = job.stats.reduce((a, k) => a + delta(k), 0)
      if (add <= 0) continue
      const current = daily.prog[job.id] ?? 0
      const updated = current + add
      if (updated >= job.target) {
        // Award bounty and cycle to next loop
        // a big jump can finish the same bounty more than once
        const times = Math.floor(updated / job.target)
        pay += job.coins * times
        daily.prog[job.id] = updated % job.target
        daily.tiers[job.id] = (daily.tiers[job.id] ?? 0) + times
        notes.push(`${job.emoji} Tier ${daily.tiers[job.id]} done: ${job.label} +${job.coins * times} 🪙`)
      } else {
        daily.prog[job.id] = updated
      }
    }

    prev = snapshot
    const wallet = { ...st.wallet, daily, coins: st.wallet.coins + pay }
    saveWallet(wallet)
    store.setState({ wallet })
    if (notes.length) st.addCoins(0, notes.join(' · '), false)
  })
}
