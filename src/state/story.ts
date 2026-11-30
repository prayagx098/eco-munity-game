import { makeRoomForTrees } from './forest'
import { create } from 'zustand'
import { useGame, type Stats } from './gameStore'
import { api, guestPid, useAuth } from './auth'
import { HEAPS, HOUSES, POND, SAPLING_SPOTS, TAPS } from './world'
import { triggerCinematic } from './sceneRegistry'
import { sfx } from '../audio/audio'

/**
 * THE LOST CHRONICLES OF THORNE: SECRETS OF THE SUNKEN SANCTUARY
 *
 * An Uncharted-style mystery adventure driven by environmental clues, hidden mechanisms,
 * ancient archeology, and seamless exploration. Players uncover the field journal of missing
 * explorer Professor Arthur Thorne and unlock the lost zero-emission Sunken Sanctuary.
 */

export interface Line {
  who: string
  text: string
}

export interface Speaker {
  name: string
  emoji: string
  color: string
}

export const SPEAKERS: Record<string, Speaker> = {
  narrator: { name: 'Field Chronicle', emoji: '📜', color: '#b45309' },
  thorne: { name: 'Prof. Arthur Thorne', emoji: '🧭', color: '#d97706' },
  vance: { name: 'Dr. Evelyn Vance', emoji: '🔍', color: '#0284c7' },
  rao: { name: 'Mrs. Rao', emoji: '👩‍🏫', color: '#a855f7' },
  joy: { name: 'Farmer Joy', emoji: '👨‍🌾', color: '#16a34a' },
  ada: { name: 'Ms. Ada', emoji: '👩‍🔬', color: '#0ea5e9' },
  sam: { name: 'Ranger Sam', emoji: '🧢', color: '#65a30d' },
  lee: { name: 'Lifeguard Lee', emoji: '🛟', color: '#ef4444' },
}

export type Obj =
  | { id: string; kind: 'stat'; stat: keyof Stats; n: number; text: string; where?: string }
  | { id: string; kind: 'zone'; zone: string; text: string; where?: string }
  | { id: string; kind: 'delivered'; n: number; text: string; where?: string }
  | { id: string; kind: 'puzzle'; puzzle: keyof PuzzleState; text: string; where?: string }

export interface Relic {
  name: string
  emoji: string
  color: string
}

export interface Chapter {
  id: string
  title: string
  emoji: string
  relic: Relic
  /** backwards-compatibility alias for relic */
  spark: Relic
  intro: Line[]
  objectives: Obj[]
  outro: Line[]
  fact: string
  reward: number
}

export interface PuzzleState {
  deskInspected: boolean
  meridianSolved: boolean
  sentinelOpened: boolean
  sluiceOpened: boolean
  beachMirrorAligned: boolean
  canyonGateUnlocked: boolean
  gearsSolved: boolean
  solariumCoreActivated: boolean
}

export const initialPuzzleState: PuzzleState = {
  deskInspected: false,
  meridianSolved: false,
  sentinelOpened: false,
  sluiceOpened: false,
  beachMirrorAligned: false,
  canyonGateUnlocked: false,
  gearsSolved: false,
  solariumCoreActivated: false,
}

export const PROLOGUE: Line[] = [
  { who: 'narrator', text: 'Thirty years ago, legendary environmental explorer Professor Arthur Thorne vanished into the mountains searching for the Sunken Sanctuary.' },
  { who: 'vance', text: 'Hello, {name}! I am Dr. Evelyn Vance from the Archeological Survey. I uncovered whispers of Thorne\'s lost field notes right here in CYBERSQUARE!' },
  { who: 'vance', text: 'The ancients mastered geothermal, solar, and hydrological harmony centuries ago. Their secrets are hidden all across the town and the uncharted canyon valley.' },
  { who: 'vance', text: 'Every relic requires sharp wits, keen observation, and real eco-actions to awaken. Are you ready to solve the mystery of Thorne?' },
]

export const CHAPTERS: Chapter[] = [
  {
    id: 'ch1_journal',
    title: 'The Scholar\'s Secret',
    emoji: '📓',
    relic: { name: 'Thorne\'s Field Journal', emoji: '📓', color: '#d97706' },
    spark: { name: 'Thorne\'s Field Journal', emoji: '📓', color: '#d97706' },
    intro: [
      { who: 'vance', text: 'Thorne\'s first entry says: "Beneath the scholar\'s desk where young minds read, what was hidden shall be freed."' },
      { who: 'vance', text: 'Investigate Thorne\'s old study desk at CYBERSQUARE Library. The parchment is coated in dust and soot—sort 5 pieces of litter to clean and decipher the text!' },
    ],
    objectives: [
      { id: 'desk', kind: 'puzzle', puzzle: 'deskInspected', text: 'Inspect Thorne\'s Study Desk in CYBERSQUARE Library', where: 'CYBERSQUARE Building' },
      { id: 'sort', kind: 'stat', stat: 'sorted', n: 5, text: 'Sort 5 pieces of litter to reveal the first diagram', where: 'Town Plaza & paths' },
    ],
    outro: [
      { who: 'thorne', text: '"If you read this, you have the eye of an explorer. The town plaza is not merely a crossroads; it is a celestial solar meridian."' },
      { who: 'vance', text: 'Incredible work, {name}! Thorne\'s leatherbound Journal is unlocked in your HUD!' },
    ],
    fact: 'Ancient architecture utilized precise solar orientation for passive heating, day lighting, and natural cross-breeze cooling.',
    reward: 50,
  },
  {
    id: 'ch2_meridian',
    title: 'The Sun-Dagger Meridian',
    emoji: '☀️',
    relic: { name: 'The Meridian Sun-Disc', emoji: '☀️', color: '#eab308' },
    spark: { name: 'The Meridian Sun-Disc', emoji: '☀️', color: '#eab308' },
    intro: [
      { who: 'thorne', text: '"Four animal stone guardians watch the Town Plaza: Eagle, Turtle, Fox, Owl. Align their gazes toward the solar meridian."' },
      { who: 'vance', text: 'Find the 4 carved stone pillars around Town Plaza and rotate them into position. Also, water 2 garden plots to uncover the subterranean gears!' },
    ],
    objectives: [
      { id: 'pillars', kind: 'puzzle', puzzle: 'meridianSolved', text: 'Align the 4 Animal Stone Pillars in Town Plaza', where: 'Town Plaza' },
      { id: 'water', kind: 'stat', stat: 'watered', n: 2, text: 'Water 2 garden crops to lubricate the underground mechanism', where: 'Community Garden' },
    ],
    outro: [
      { who: 'narrator', text: 'Click! The ground trembles as the central meridian pedestal rises, revealing the gleaming Meridian Sun-Disc!' },
      { who: 'vance', text: 'A masterpiece of ancient solar engineering! The disc points north-east toward the pine woods.' },
    ],
    fact: 'Solar meridian tracking was used thousands of years ago to accurately measure solstices, seasons, and agricultural cycles.',
    reward: 60,
  },
  {
    id: 'ch3_sentinel',
    title: 'The Sentinel of the Pines',
    emoji: '🌲',
    relic: { name: 'The Jade Astrolabe', emoji: '🧭', color: '#10b981' },
    spark: { name: 'The Jade Astrolabe', emoji: '🧭', color: '#10b981' },
    intro: [
      { who: 'thorne', text: '"North-east into the pine woods, the roots of the ancient Sentinel Tree hold the Jade Astrolabe in a locked stone chest."' },
      { who: 'sam', text: 'The soil is compacted and dry around the grove, {name}. Plant 2 tree saplings to revitalize root health and ease the pressure on the chest!' },
    ],
    objectives: [
      { id: 'trees', kind: 'stat', stat: 'trees', n: 2, text: 'Plant 2 tree saplings in the Pine Forest', where: 'Pine Forest' },
      { id: 'sentinel', kind: 'puzzle', puzzle: 'sentinelOpened', text: 'Open the Sentinel Stone Chest in the woods', where: 'Pine Forest NE' },
    ],
    outro: [
      { who: 'sam', text: 'Look how the forest breathes again! The root pressure released the chest latch!' },
      { who: 'vance', text: 'The Jade Astrolabe is ours! Its engraved rings calculate hydrological flow and river currents.' },
    ],
    fact: 'Trees share nutrients and water through underground mycorrhizal fungal networks, sustaining the whole woodland canopy.',
    reward: 70,
  },
  {
    id: 'ch4_sluice',
    title: 'The Submerged Sluice',
    emoji: '🗝️',
    relic: { name: 'The Sunken Aqueduct Key', emoji: '🗝️', color: '#06b6d4' },
    spark: { name: 'The Sunken Aqueduct Key', emoji: '🗝️', color: '#06b6d4' },
    intro: [
      { who: 'thorne', text: '"The ancient aqueduct fed the mountain valley from the lake. Clear the counterweights of debris to free the bronze sluice."' },
      { who: 'ada', text: 'Rubbish in the duck pond and a leaking tap have jammed the water pressure. Clean 2 trash items from the pond, fix 1 leaking tap, then pull the sluice lever!' },
    ],
    objectives: [
      { id: 'pond', kind: 'stat', stat: 'pondCleaned', n: 2, text: 'Clear 2 pieces of submerged rubbish from Duck Pond', where: 'Duck Pond Park' },
      { id: 'tap', kind: 'stat', stat: 'tapsFixed', n: 1, text: 'Fix 1 leaking tap to restore pressure balance', where: 'Around town' },
      { id: 'sluice', kind: 'puzzle', puzzle: 'sluiceOpened', text: 'Pull the Ancient Aqueduct Sluice Lever by the pond weir', where: 'Duck Pond Weir' },
    ],
    outro: [
      { who: 'narrator', text: 'With a rumble, the bronze sluice gate lifts, letting fresh water rush into the stone channel. In the recess lies the Sunken Aqueduct Key!' },
      { who: 'ada', text: 'Remarkable! Ancient zero-energy gravity aqueducts worked without pumps!' },
    ],
    fact: 'Gravity-fed aqueducts carried millions of litres of freshwater daily across ancient cities without consuming any fossil fuels.',
    reward: 80,
  },
  {
    id: 'ch5_mirror',
    title: 'The Sea-Cave Catacombs',
    emoji: '🪨',
    relic: { name: 'The Canyon Glyph Tablet', emoji: '🪨', color: '#f97316' },
    spark: { name: 'The Canyon Glyph Tablet', emoji: '🪨', color: '#f97316' },
    intro: [
      { who: 'thorne', text: '"Ride along the coast road to Sunset Beach. Inside the sea cliffs, position the bronze reflector to cast sunlight onto the hidden wall glyphs."' },
      { who: 'lee', text: 'Take a zero-emission Solar Cycle or Scooter along the coastal road to Sunset Beach, then align the bronze cave mirror!' },
    ],
    objectives: [
      { id: 'ride', kind: 'stat', stat: 'rode', n: 1, text: 'Ride a Solar Cycle or Scooter', where: 'Any vehicle stand' },
      { id: 'beach', kind: 'zone', zone: 'beach', text: 'Travel along the path to Sunset Beach', where: 'East coastal shore' },
      { id: 'mirror', kind: 'puzzle', puzzle: 'beachMirrorAligned', text: 'Adjust the Bronze Sun Reflector at the Sea Cave', where: 'Sunset Beach Cliffs' },
    ],
    outro: [
      { who: 'narrator', text: 'A golden beam of natural sunlight strikes the cave wall. Ancient glyphs flare to life, releasing the heavy Canyon Glyph Tablet!' },
      { who: 'lee', text: 'That beam illuminated the entire cavern without a single electric wire. Pure natural engineering!' },
    ],
    fact: 'Natural light reflectors and solar tubes can replace daytime electric lighting in large buildings by 70% to 90%.',
    reward: 90,
  },
  {
    id: 'ch6_canyon',
    title: 'Crossing into The Ancient Valley',
    emoji: '⛰️',
    relic: { name: 'The Core Keystone', emoji: '💎', color: '#8b5cf6' },
    spark: { name: 'The Core Keystone', emoji: '💎', color: '#8b5cf6' },
    intro: [
      { who: 'vance', text: 'The time has come! The Glyph Tablet unlocks the great stone Monolith at the Canyon Pass south of Whispering Woods.' },
      { who: 'vance', text: 'Cross the ancient stone arch bridge into The Ancient Valley, enter the Hall of Gears, and solve the pressure plate puzzle!' },
    ],
    objectives: [
      { id: 'canyon', kind: 'zone', zone: 'canyon', text: 'Travel south past Whispering Woods to the Canyon Pass', where: 'South border' },
      { id: 'gate', kind: 'puzzle', puzzle: 'canyonGateUnlocked', text: 'Insert the Glyph Tablet into the Canyon Gate Monolith', where: 'Canyon Bridge Gate' },
      { id: 'gears', kind: 'puzzle', puzzle: 'gearsSolved', text: 'Solve the twin pressure plates in the Hall of Gears', where: 'The Ancient Valley' },
    ],
    outro: [
      { who: 'narrator', text: 'The monumental stone gears grind smoothly as water fills the hydraulic turbine. A hidden pedestal opens, revealing the Core Keystone!' },
      { who: 'vance', text: 'We have bridged the modern world and the ancient civilization. Only the Sunken Sanctuary Solarium remains!' },
    ],
    fact: 'Hydraulic gear mechanisms provided kinetic rotational power for mills and workshops using only falling water currents.',
    reward: 120,
  },
  {
    id: 'ch7_solarium',
    title: 'Awakening the Sunken Sanctuary',
    emoji: '✨',
    relic: { name: 'The Solarium Core', emoji: '✨', color: '#ec4899' },
    spark: { name: 'The Solarium Core', emoji: '✨', color: '#ec4899' },
    intro: [
      { who: 'thorne', text: '"At the heart of the valley rests the Solarium Core—a colossal geothermal hydro-sun engine. Place the Keystone and awaken the sanctuary."' },
      { who: 'vance', text: 'Step into the grand sunken amphitheater courtyard at the center of the Ancient Valley. Insert the Keystone to complete Thorne\'s chronicle!' },
    ],
    objectives: [
      { id: 'sanctuary', kind: 'zone', zone: 'sanctuary', text: 'Enter the Sunken Sanctuary Courtyard', where: 'Center of Ancient Valley' },
      { id: 'core', kind: 'puzzle', puzzle: 'solariumCoreActivated', text: 'Activate the Solarium Core Pedestal', where: 'Sunken Sanctuary Center' },
    ],
    outro: [
      { who: 'narrator', text: '✨ The Core Keystone locks into place! The giant solar brass rings spin into motion, geothermal fountains erupt with sparkling blue water, and radiant golden light bathes the entire valley! ✨' },
      { who: 'thorne', text: '"To the one who followed my steps: you proved that harmony with the Earth is not lost to the past—it is our future."' },
      { who: 'vance', text: 'You did it, {name}! You solved Professor Thorne\'s mystery and awakened the Sunken Sanctuary!' },
    ],
    fact: 'Geothermal energy tapped directly from the Earth\'s heat provides 24/7 baseline clean energy with zero carbon emissions.',
    reward: 250,
  },
]

export type Stage = 'new' | 'intro' | 'active' | 'outro' | 'finished'

interface Dialog {
  lines: Line[]
  i: number
  then: 'prologue' | 'intro' | 'outro' | 'none'
}

interface StoryState {
  chapter: number
  stage: Stage
  base: Stats | null
  baseDelivered: number
  seen: string[]
  startZone: string | null
  completed: string[]
  dialog: Dialog | null
  bookOpen: boolean
  puzzles: PuzzleState
  ready: boolean
  saved: 'loading' | 'saving' | 'saved' | 'offline' | 'error'
  setBook: (o?: boolean) => void
  advance: () => void
  skip: () => void
  restart: () => void
  setPuzzle: <K extends keyof PuzzleState>(key: K, val: PuzzleState[K]) => void
}

const DEFAULTS = {
  chapter: 0,
  stage: 'new' as Stage,
  base: null,
  baseDelivered: 0,
  seen: [] as string[],
  startZone: null,
  completed: [] as string[],
  dialog: null,
  bookOpen: false,
  puzzles: { ...initialPuzzleState },
}

export const useStory = create<StoryState>()((set, get) => ({
  ...DEFAULTS,
  ready: false,
  saved: 'loading',
  setBook: (o) => set((s) => ({ bookOpen: o ?? !s.bookOpen })),
  advance: () => {
    const d = get().dialog
    if (!d) return
    if (d.i + 1 < d.lines.length) set({ dialog: { ...d, i: d.i + 1 } })
    else finishDialog(d.then)
  },
  skip: () => {
    const d = get().dialog
    if (d) finishDialog(d.then)
  },
  restart: () => set({ ...DEFAULTS }),
  setPuzzle: (k, v) => set((s) => ({ puzzles: { ...s.puzzles, [k]: v } })),
}))

const persisted = (s: StoryState) => ({
  chapter: s.chapter,
  stage: s.stage,
  base: s.base,
  baseDelivered: s.baseDelivered,
  seen: s.seen,
  startZone: s.startZone,
  completed: s.completed,
  puzzles: s.puzzles,
})

let remoteOk = false
let gen = 0
let saveTimer: ReturnType<typeof setTimeout> | null = null

const loggedIn = () => useAuth.getState().status === 'in'
const saveRequest = () => (loggedIn() ? { path: '/api/me/story', method: 'PUT' } : { path: `/api/story?pid=${encodeURIComponent(guestPid)}`, method: 'PUT' })

async function saveNow(keepalive = false) {
  if (!remoteOk) return
  const { path, method } = saveRequest()
  try {
    const r = await api(path, { method, keepalive, body: JSON.stringify({ state: persisted(useStory.getState()) }) })
    useStory.setState({ saved: r.ok ? 'saved' : 'error' })
  } catch {
    useStory.setState({ saved: 'error' })
  }
}

useStory.subscribe((s, p) => {
  if (!remoteOk || JSON.stringify(persisted(s)) === JSON.stringify(persisted(p))) return
  useStory.setState({ saved: 'saving' })
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => void saveNow(), 700)
})
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => void saveNow(true))

async function loadRemote(myGen: number) {
  const started = Date.now()
  let givenUp = false
  while (!remoteOk && myGen === gen) {
    try {
      const account = loggedIn()
      const r = await api(account ? '/api/me' : `/api/story?pid=${encodeURIComponent(guestPid)}`, {}, 8000)
      if (!r.ok) throw new Error(String(r.status))
      const j = await r.json()
      if (myGen !== gen) return
      const state = (account ? j.story : j.state) as Partial<StoryState> | null
      remoteOk = true
      if (state && typeof state.stage === 'string') {
        useStory.setState({
          ...persisted({ ...DEFAULTS, ...state, puzzles: { ...initialPuzzleState, ...(state.puzzles ?? {}) } } as StoryState),
          ready: true,
          saved: 'saved',
        })
      } else {
        useStory.setState({ ready: true, saved: 'saved' })
      }
      if (!state) void saveNow()
      return
    } catch {
      if (!givenUp && Date.now() - started > 20000) {
        givenUp = true
        useStory.setState({ ready: true, saved: 'offline' })
      }
      await new Promise((res) => setTimeout(res, 4000))
    }
  }
}

let lastKey = ''
function syncWithAuth() {
  const a = useAuth.getState()
  const key = a.status === 'in' ? `in:${a.user?.id}` : a.status === 'guest' ? 'guest' : 'none'
  if (key === lastKey) return
  lastKey = key
  gen++
  remoteOk = false
  if (saveTimer) clearTimeout(saveTimer)
  useStory.setState({ ...DEFAULTS, ready: false, saved: 'loading' })
  if (key !== 'none') void loadRemote(gen)
}
if (typeof window !== 'undefined') {
  useAuth.subscribe(syncWithAuth)
  syncWithAuth()
}

const fill = (lines: Line[]): Line[] => {
  const name = useGame.getState().profile.name || 'friend'
  return lines.map((l) => ({ ...l, text: l.text.replaceAll('{name}', name) }))
}

const totalDelivered = (d: { recycle: number; compost: number; trash: number }) => d.recycle + d.compost + d.trash

export interface ObjProgress {
  obj: Obj
  have: number
  need: number
  done: boolean
}

export function progressOf(ch: Chapter, st = useStory.getState(), g = useGame.getState()): ObjProgress[] {
  return ch.objectives.map((obj) => {
    if (obj.kind === 'stat') {
      const b = st.base?.[obj.stat] ?? g.stats[obj.stat]
      const have = Math.max(0, Math.min(obj.n, g.stats[obj.stat] - b))
      return { obj, have, need: obj.n, done: have >= obj.n }
    }
    if (obj.kind === 'delivered') {
      const have = Math.max(0, Math.min(obj.n, totalDelivered(g.delivered) - st.baseDelivered))
      return { obj, have, need: obj.n, done: have >= obj.n }
    }
    if (obj.kind === 'puzzle') {
      const done = !!st.puzzles[obj.puzzle]
      return { obj, have: done ? 1 : 0, need: 1, done }
    }
    const done = st.seen.includes(obj.zone)
    return { obj, have: done ? 1 : 0, need: 1, done }
  })
}

function prepare(ch: Chapter) {
  const g = useGame.getState()
  const need = (id: string) => ch.objectives.some((o) => o.id === id)
  if (need('sort')) {
    for (let i = g.trash.filter((t) => !t.inPond).length; i < 6; i++) g.spawnTrash((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8)
  }
  if (need('water')) useGame.setState((s) => ({ plots: { ...s.plots, 'plot-0': 85, 'plot-1': 80 } }))
  if (need('trees')) {
    useGame.setState((s) => {
      const open = s.saplings.filter((p) => !p.planted).length
      if (open >= 2) return {}
      const extra = SAPLING_SPOTS.filter(([x, z]) => !s.saplings.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5))
        .slice(0, 2 - open)
        .map(([x, z], i) => ({ id: `story-sapling-${Date.now()}-${i}`, x, z, planted: false }))
      return { saplings: makeRoomForTrees([...s.saplings, ...extra], s.elapsed, 2) }
    })
  }
  if (need('lights')) useGame.setState((s) => ({ lights: { ...s.lights, [HOUSES[1].id]: true, [HOUSES[5].id]: true } }))
  if (need('tap')) useGame.setState((s) => ({ leaks: { ...s.leaks, [TAPS[0].id]: true } }))
  if (need('pond')) {
    const inPond = g.trash.filter((t) => t.inPond).length
    for (let i = inPond; i < 2; i++) g.spawnTrash(POND.x + (Math.random() - 0.5) * 6, POND.z + (Math.random() - 0.5) * 6, true)
  }
  if (need('hub')) useGame.setState((s) => ({ heaps: { ...s.heaps, [HEAPS[0].id]: true } }))
}

function finishDialog(then: Dialog['then']) {
  const st = useStory.getState()
  const g = useGame.getState()
  const ch = CHAPTERS[st.chapter]
  if (then === 'prologue') {
    useStory.setState({ dialog: null, stage: 'intro' })
    return
  }
  if (then === 'intro') {
    prepare(ch)
    useStory.setState({ dialog: null, stage: 'active', base: { ...useGame.getState().stats }, baseDelivered: totalDelivered(useGame.getState().delivered), seen: [], startZone: g.zone })
    g.pushToast({ kind: 'info', emoji: ch.emoji, title: `Chapter ${st.chapter + 1}: ${ch.title}`, text: 'Open Thorne\'s Journal (📖) any time to see your clues.' })
    return
  }
  if (then === 'outro') {
    g.addCoins(ch.reward, `${ch.relic.name} recovered!`)
    g.pushToast({ kind: 'badge', emoji: ch.relic.emoji, title: `${ch.relic.name} recovered!`, text: ch.fact })
    const completed = [...st.completed, ch.id]
    if (st.chapter + 1 >= CHAPTERS.length) useStory.setState({ dialog: null, stage: 'finished', completed, bookOpen: true })
    else useStory.setState({ dialog: null, chapter: st.chapter + 1, stage: 'intro', base: null, seen: [], completed })
    return
  }
  useStory.setState({ dialog: null })
}

const busy = () => {
  const s = useGame.getState()
  return s.screen !== 'playing' || s.paused || s.roundComplete || !!s.chatWith || s.shopOpen || s.goodsCounter !== 0 || s.invOpen || s.binOpen || s.quiz !== null || s.bigMap || s.badgesOpen || !!s.carrying
}

function tick() {
  const g = useGame.getState()
  if (g.screen !== 'playing') return
  const st = useStory.getState()
  if (!st.ready) return
  if (st.stage === 'active') {
    const ch = CHAPTERS[st.chapter]
    if (st.startZone !== null && g.zone !== st.startZone) useStory.setState({ startZone: null })
    else if (g.zone && g.zone !== st.startZone && !st.seen.includes(g.zone)) useStory.setState({ seen: [...st.seen, g.zone] })
    if (st.base) {
      const fixed = { ...st.base }
      let changed = false
      for (const k of Object.keys(fixed) as (keyof Stats)[]) if (g.stats[k] < fixed[k]) ((fixed[k] = g.stats[k]), (changed = true))
      if (changed) useStory.setState({ base: fixed })
    }
    if (progressOf(ch).every((p) => p.done)) useStory.setState({ stage: 'outro' })
  }
  const now = useStory.getState()
  if (now.dialog || busy()) return
  if (now.stage === 'new') useStory.setState({ dialog: { lines: fill(PROLOGUE), i: 0, then: 'prologue' } })
  else if (now.stage === 'intro') useStory.setState({ dialog: { lines: fill(CHAPTERS[now.chapter].intro), i: 0, then: 'intro' } })
  else if (now.stage === 'outro') useStory.setState({ dialog: { lines: fill(CHAPTERS[now.chapter].outro), i: 0, then: 'outro' } })
}

if (typeof window !== 'undefined') {
  queueMicrotask(() => {
    useGame.subscribe(tick)
  })
}
useStory.subscribe((s, p) => {
  if (s.stage !== p.stage || s.dialog !== p.dialog || s.ready !== p.ready || s.puzzles !== p.puzzles) tick()
})

if (typeof window !== 'undefined') {
  window.addEventListener('eco-puzzle', (e: Event) => {
    const id = (e as CustomEvent).detail?.id
    if (id === 'desk') triggerInspectDesk()
    else if (id === 'meridian') triggerMeridianPillars()
    else if (id === 'sentinel') triggerSentinelChest()
    else if (id === 'sluice') triggerSluiceLever()
    else if (id === 'mirror') triggerBeachMirror()
    else if (id === 'gate') triggerCanyonGate()
    else if (id === 'gears') triggerGearPuzzle()
    else if (id === 'solarium') triggerSolariumCore()
  })
}

/** Interactive puzzle trigger functions with close-up cinematic camera */

export function triggerInspectDesk() {
  const st = useStory.getState()
  if (st.puzzles.deskInspected) return
  sfx('discover')
  triggerCinematic([-2.8, 1.1, -20.8], [1.8, 1.4, 1.8], 3.2, 'Thorne\'s Study Desk', 'A secret drawer clicks open under the floorboards!')
  useStory.getState().setPuzzle('deskInspected', true)
  useGame.getState().pushToast({ kind: 'info', emoji: '📜', title: 'Journal Uncovered!', text: 'Thorne\'s Field Journal was hidden beneath the library floorboards.' })
}

export function triggerMeridianPillars() {
  const st = useStory.getState()
  if (st.puzzles.meridianSolved) return
  sfx('discover')
  triggerCinematic([0, 1.2, 0], [2.8, 2.2, 2.8], 3.5, 'The Meridian Sun-Disc', 'The four animal guardian pillars align with the solar meridian!')
  useStory.getState().setPuzzle('meridianSolved', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '☀️', title: 'Meridian Aligned!', text: 'The bronze Sun-Disc emerged in the center of Town Plaza.' })
}

export function triggerSentinelChest() {
  const st = useStory.getState()
  if (st.puzzles.sentinelOpened) return
  sfx('discover')
  triggerCinematic([42, 1.0, -44], [2.2, 1.6, 2.2], 3.2, 'The Sentinel Chest', 'Ancient roots ease back, opening the stone chest!')
  useStory.getState().setPuzzle('sentinelOpened', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '🧭', title: 'Jade Astrolabe Found!', text: 'Calculates hydrological flows and hidden waterways.' })
}

export function triggerSluiceLever() {
  const st = useStory.getState()
  if (st.puzzles.sluiceOpened) return
  sfx('water')
  triggerCinematic([24.5, 0.8, -26], [2.4, 2.0, 2.4], 3.4, 'Ancient Aqueduct Weir', 'Water surges through the stone sluice, clearing the channel!')
  useStory.getState().setPuzzle('sluiceOpened', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '🗝️', title: 'Aqueduct Sluice Opened!', text: 'The Sunken Aqueduct Key has been retrieved.' })
}

export function triggerBeachMirror() {
  const st = useStory.getState()
  if (st.puzzles.beachMirrorAligned) return
  sfx('discover')
  triggerCinematic([54, 1.8, 20], [2.6, 1.8, 2.6], 3.4, 'Sea Cave Sun Reflector', 'The bronze mirror directs sunlight into the sea-cliff cave!')
  useStory.getState().setPuzzle('beachMirrorAligned', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '🪨', title: 'Glyphs Illuminated!', text: 'The Canyon Glyph Tablet has been revealed.' })
}

export function triggerCanyonGate() {
  const st = useStory.getState()
  if (st.puzzles.canyonGateUnlocked) return
  sfx('fanfare')
  triggerCinematic([0, 2.5, 82], [4.5, 3.5, 4.5], 4.0, 'The Canyon Gate Monolith', 'The ancient suspension bridge extends across the misty gorge!')
  useStory.getState().setPuzzle('canyonGateUnlocked', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '🌉', title: 'Canyon Bridge Lowered!', text: 'The path into The Ancient Valley is now unlocked.' })
}

export function triggerGearPuzzle() {
  const st = useStory.getState()
  if (st.puzzles.gearsSolved) return
  sfx('discover')
  triggerCinematic([-24, 1.5, 108], [3.2, 2.4, 3.2], 3.5, 'The Hall of Gears', 'Massive hydraulic stone gears rotate in perfect unison!')
  useStory.getState().setPuzzle('gearsSolved', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '💎', title: 'Gears Aligned!', text: 'The Core Keystone chamber has opened.' })
}

export function triggerSolariumCore() {
  const st = useStory.getState()
  if (st.puzzles.solariumCoreActivated) return
  sfx('fanfare')
  triggerCinematic([0, 2.0, 126], [4.8, 3.8, 4.8], 5.0, 'The Sunken Sanctuary Solarium', 'The geothermal core awakens! Radiant solar energy restores the valley!')
  useStory.getState().setPuzzle('solariumCoreActivated', true)
  useGame.getState().pushToast({ kind: 'badge', emoji: '✨', title: 'Sanctuary Awakened!', text: 'You have completed the Lost Chronicle of Arthur Thorne!' })
}

/** how many Relics are back (0..7) */
export const sparksOf = (completed: string[]) => completed.length
export const relicsOf = sparksOf
