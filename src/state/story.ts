import { makeRoomForTrees } from './forest'
import { create } from 'zustand'
import { useGame, type Stats } from './gameStore'
import { api, guestPid, useAuth } from './auth'
import { GATE_BARRIER, GATE_BARRIER_Z, POND, SAPLING_SPOTS, TAPS, setDynamicObstacle } from './world'
import { cinematic, player, triggerCinematic } from './sceneRegistry'
import { SITES, storySite, type PuzzleKey } from './storySites'
import { PUZZLES } from './puzzles'
import { useSettings } from './settings'
import { sfx } from '../audio/audio'

/**
 * THE KEEPER OF THE QUIET SPRING
 *
 * The mystery: thirty years ago Professor Arthur Thorne walked out of town, and everyone decided he had stolen
 * the "Heart of the Valley". Now the pond and wells are running low. By following his riddles, the player learns
 * what he really did: he looked after the spring that feeds the town, and left a trail so that someone who cares,
 * and does the work, could take over.
 *
 * Every chapter has eco jobs first and then a puzzle that has to be worked out (see puzzles.ts).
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
  narrator: { name: 'Storyteller', emoji: '📜', color: '#d97706' },
  thorne: { name: "Prof. Thorne's note", emoji: '✒️', color: '#f59e0b' },
  rao: { name: 'Mrs. Rao', emoji: '👩‍🏫', color: '#c084fc' },
  joy: { name: 'Farmer Joy', emoji: '👨‍🌾', color: '#4ade80' },
  ada: { name: 'Ms. Ada', emoji: '👩‍🔬', color: '#38bdf8' },
  sam: { name: 'Ranger Sam', emoji: '🧢', color: '#a3e635' },
  lee: { name: 'Lifeguard Lee', emoji: '🛟', color: '#f87171' },
}

export type Obj =
  | { id: string; kind: 'stat'; stat: keyof Stats; n: number; text: string; where?: string }
  | { id: string; kind: 'zone'; zone: string; text: string; where?: string }
  | { id: string; kind: 'delivered'; n: number; text: string; where?: string }
  | { id: string; kind: 'puzzle'; puzzle: PuzzleKey; text: string; where?: string }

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
  intro: Line[]
  objectives: Obj[]
  outro: Line[]
  fact: string
  reward: number
}

export type PuzzleState = Record<PuzzleKey, boolean>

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
      { who: 'narrator', text: "Eco-munity has a story the grown-ups do not like to tell, about a missing professor and a missing treasure." },
      { who: 'rao', text: "{name}! I am so glad I found you. Something is wrong with our water, and I think it is tied to something that happened long ago." },
      { who: 'rao', text: "I need someone who is good at noticing things and not afraid to get their hands dirty. Will you help me find out the truth?" },
]

export const CHAPTERS: Chapter[] = [
  {
    id: 'k1_satchel',
    title: "The Man Who Vanished",
    emoji: '🗄️',
    relic: { name: "Thorne's Satchel", emoji: '🎒', color: '#d97706' },
    intro: [
      { who: 'rao', text: "{name}, look at the duck pond. It is lower than last week, and the old wells are dropping too. I have only seen this once before." },
      { who: 'rao', text: "Thirty years ago Professor Thorne walked out of town. The same week, the Heart of the Valley went missing, and people decided he had stolen it." },
      { who: 'rao', text: "I never believed that. His old desk still stands by the school porch, locked. Help tidy up around town first. Then we will try the lock." },
    ],
    objectives: [
      { id: "sort", kind: "stat", stat: "sorted", n: 5, text: "Sort 5 pieces of litter", where: "Town Plaza and paths" },
      { id: "desk", kind: "puzzle", puzzle: "deskInspected", text: "Open the lock on Thorne's desk", where: "By the school porch" },
    ],
    outro: [
      { who: 'narrator', text: "Inside the satchel lies a journal. Half of its pages have been torn out." },
      { who: 'thorne', text: "If you are reading this, you opened my lock instead of breaking it. Good. They will call me a thief. Do not take my word that I am not. Follow me and see." },
      { who: 'rao', text: "His handwriting... {name}, the next page shows four animals standing around our own plaza." },
    ],
    fact: "Rain is where nearly all our fresh water begins. It soaks into the ground and slowly feeds springs, wells and rivers.",
    reward: 50,
  },
  {
    id: 'k2_watchers',
    title: "The Four Watchers",
    emoji: '🧭',
    relic: { name: "Meridian Sun-Disc", emoji: '☀️', color: '#eab308' },
    intro: [
      { who: 'thorne', text: "Four Watchers stand in the plaza. They have been looking the wrong way ever since I turned them. Turned right, they will give back what they guard." },
      { who: 'rao', text: "Their stone gears are stiff with dry dust. The old pipe under the plaza runs from the garden, so water the garden and the gears should loosen." },
    ],
    objectives: [
      { id: "water", kind: "stat", stat: "watered", n: 2, text: "Water 2 garden plots to loosen the gears", where: "Community Garden" },
      { id: "pillars", kind: "puzzle", puzzle: "meridianSolved", text: "Turn the Four Watchers the right way", where: "Town Plaza" },
    ],
    outro: [
      { who: 'narrator', text: "A bronze disc rises from the pedestal. Words are scratched into the back of it." },
      { who: 'thorne', text: "I did take the key to the Heart of the Valley. Ask the oldest tree why." },
      { who: 'rao', text: "So he DID take something... I need to know why. The oldest tree is out in the Pine Forest." },
    ],
    fact: "The sun rises in the east and sets in the west. People have used shadows to find directions and tell the time for thousands of years.",
    reward: 60,
  },
  {
    id: 'k3_tree',
    title: "Ask the Oldest Tree",
    emoji: '🌳',
    relic: { name: "Jade Compass", emoji: '🧭', color: '#10b981' },
    intro: [
      { who: 'sam', text: "That old stone chest? Its roots have gripped it for as long as I have been a ranger. The soil here is thin and washing away." },
      { who: 'sam', text: "Young trees would hold it together. Plant two saplings for me, {name}, and then see what the carvings on the chest want." },
    ],
    objectives: [
      { id: "trees", kind: "stat", stat: "trees", n: 2, text: "Plant 2 saplings to hold the soil", where: "Pine Forest" },
      { id: "sentinel", kind: "puzzle", puzzle: "sentinelOpened", text: "Solve the carvings on the Old Tree's chest", where: "Pine Forest, north-east" },
    ],
    outro: [
      { who: 'thorne', text: "A company came to pipe our spring away and sell it. The paper they carried said whoever held the key held the water. So I took the key, and I ran." },
      { who: 'thorne', text: "I could not prove it, and they were louder than me. Better to be called a thief than to let the town go dry." },
      { who: 'sam', text: "He was not stealing from the town. He was keeping it safe FOR the town!" },
    ],
    fact: "Tree roots hold soil in place and help rain soak into the ground, instead of rushing away over the surface.",
    reward: 70,
  },
  {
    id: 'k4_gate',
    title: "The Water Gate",
    emoji: '💧',
    relic: { name: "Aqueduct Key", emoji: '🗝️', color: '#06b6d4' },
    intro: [
      { who: 'ada', text: "This map shows an old water channel running from the duck pond all the way south. Its gate has not moved in years." },
      { who: 'ada', text: "Rubbish in the pond is blocking the intake, and a leaking tap is wasting the pressure. Fix both, then try the gate." },
    ],
    objectives: [
      { id: "pond", kind: "stat", stat: "pondCleaned", n: 2, text: "Fish 2 pieces of rubbish out of the pond", where: "Duck Pond Park" },
      { id: "tap", kind: "stat", stat: "tapsFixed", n: 1, text: "Fix 1 leaking tap", where: "Around town" },
      { id: "sluice", kind: "puzzle", puzzle: "sluiceOpened", text: "Open the old water gate", where: "North-east of the duck pond" },
    ],
    outro: [
      { who: 'narrator', text: "Behind the gate, dry in a tin box, are a heavy key and a child's drawing of a girl with two plaits." },
      { who: 'rao', text: "...I drew that. I was eleven. I saw him leave that night, walking south. He asked me to say nothing about the key." },
      { who: 'rao', text: "He said: wait for someone who does the work, not someone who only wants the treasure. I have waited thirty years, {name}." },
    ],
    fact: "A dripping tap can waste thousands of litres of water in a year. A small fix saves a lot.",
    reward: 80,
  },
  {
    id: 'k5_light',
    title: "The Map Made of Light",
    emoji: '🪞',
    relic: { name: "Glyph Tablet", emoji: '🪨', color: '#f97316' },
    intro: [
      { who: 'rao', text: "The next page says his map to the valley is hidden where it can only be read by sunlight. He always did love the beach." },
      { who: 'lee', text: "Bronze mirrors by the sandcastle? I thought they were old junk! Ride over on a bike or scooter, no engine smoke on my beach." },
    ],
    objectives: [
      { id: "ride", kind: "stat", stat: "rode", n: 1, text: "Ride a bike, scooter or solar cart", where: "Any purple vehicle stand" },
      { id: "beach", kind: "zone", zone: "beach", text: "Travel to Sunset Beach", where: "East side of town" },
      { id: "mirror", kind: "puzzle", puzzle: "beachMirrorAligned", text: "Aim the mirrors so light reaches the stone", where: "South end of Sunset Beach" },
    ],
    outro: [
      { who: 'narrator', text: "Where the beam lands, lines glow on a stone tablet: a path past Whispering Woods, a gate, a bridge, and a valley." },
      { who: 'lee', text: "All that from sunlight and a few mirrors. Not one battery!" },
    ],
    fact: "Mirrors and light tubes can carry daylight into dark rooms, so lamps can stay switched off during the day.",
    reward: 90,
  },
  {
    id: 'k6_valley',
    title: "The Valley Nobody Visits",
    emoji: '⛰️',
    relic: { name: "Core Keystone", emoji: '💎', color: '#8b5cf6' },
    intro: [
      { who: 'rao', text: "The path runs south, past Whispering Woods, to a gate that has been shut all my life. Take the tablet. I will be listening on the radio." },
      { who: 'thorne', text: "Past the gate lie my water wheels. They decide where every bucket goes. Greedy settings drained this valley once. Share fairly." },
    ],
    objectives: [
      { id: "canyon", kind: "zone", zone: "canyon", text: "Walk south to the Canyon Pass", where: "Past Whispering Woods" },
      { id: "gate", kind: "puzzle", puzzle: "canyonGateUnlocked", text: "Solve the Valley Gate", where: "In front of the stone bridge" },
      { id: "gears", kind: "puzzle", puzzle: "gearsSolved", text: "Share the water fairly at the Water Wheels", where: "West of the valley avenue" },
    ],
    outro: [
      { who: 'narrator', text: "The wheels turn. Under the floor, water starts to move, and a gem rises from the middle of the hall." },
      { who: 'rao', text: "I can hear it over the radio! {name}, the pond just stopped falling. One more step: the spring itself is at the heart of the valley." },
    ],
    fact: "Sun, wind, moving water and heat from inside the Earth are renewable: nature keeps supplying them. Coal, oil and gas can run out.",
    reward: 120,
  },
  {
    id: 'k7_spring',
    title: "The Keeper of the Quiet Spring",
    emoji: '⛲',
    relic: { name: "Heart of the Valley", emoji: '💚', color: '#22c55e' },
    intro: [
      { who: 'thorne', text: "You have come to the Heart of the Valley. Perhaps you expected gold." },
      { who: 'thorne', text: "Place the keystone, then answer me. The spring will only wake for a keeper." },
    ],
    objectives: [
      { id: "sanctuary", kind: "zone", zone: "sanctuary", text: "Enter the Sunken Sanctuary", where: "South end of the valley" },
      { id: "core", kind: "puzzle", puzzle: "solariumCoreActivated", text: "Make the Keeper's Promise", where: "The stone basin in the middle" },
    ],
    outro: [
      { who: 'narrator', text: "Water leaps from the stones and runs north toward town. The Heart of the Valley was never gold. It is the spring, and beside it, jars of seeds saved from every plant that grew here." },
      { who: 'narrator', text: "Under the last jar is a letter. Its stamp is from this spring." },
      { who: 'thorne', text: "I am old now, and teaching another town to care for its water. I came back when I could, but my knees will not manage that road again. I hoped somebody would come." },
      { who: 'rao', text: "He is alive... and he was never a thief. We will tell the whole town, and then we will write back to him." },
      { who: 'rao', text: "{name}, a spring needs keepers. I know where we can find the first one." },
    ],
    fact: "Looking after water, soil and seeds is not a one-time rescue. It is small jobs, done again and again, by many people.",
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
  /** the puzzle window that is open right now (not saved) */
  openPuzzle: PuzzleKey | null
  ready: boolean
  saved: 'loading' | 'saving' | 'saved' | 'offline' | 'error'
  setBook: (o?: boolean) => void
  advance: () => void
  skip: () => void
  restart: () => void
  closePuzzle: () => void
  solvePuzzle: (key: PuzzleKey) => void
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
  openPuzzle: null as PuzzleKey | null,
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
  closePuzzle: () => set({ openPuzzle: null }),
  solvePuzzle: (key) => {
    if (get().puzzles[key]) return
    const def = PUZZLES[key]
    const site = SITES[key]
    set((s) => ({ openPuzzle: null, puzzles: { ...s.puzzles, [key]: true } }))
    sfx('fanfare')
    const calm = useSettings.getState().access.reducedMotion
    triggerCinematic([site.x, 1.4, site.z], [4, 3, 4], calm ? 1.6 : 3.6, def.solvedTitle, def.solvedText, () => queueMicrotask(tick))
  },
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
      // progress saved under an earlier storyline has different chapter ids, so it starts again
      const current = !!state && typeof state.stage === 'string' && (state.completed ?? []).every((id) => CHAPTERS.some((c) => c.id === id))
      if (state && current) {
        useStory.setState({
          ...persisted({ ...DEFAULTS, ...state, puzzles: { ...initialPuzzleState, ...(state.puzzles ?? {}) } } as StoryState),
          ready: true,
          saved: 'saved',
        })
      } else {
        useStory.setState({ ready: true, saved: 'saved' })
      }
      if (!current) void saveNow()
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
  if (need('tap')) useGame.setState((s) => ({ leaks: { ...s.leaks, [TAPS[0].id]: true } }))
  if (need('pond')) {
    const inPond = g.trash.filter((t) => t.inPond).length
    for (let i = inPond; i < 2; i++) g.spawnTrash(POND.x + (Math.random() - 0.5) * 6, POND.z + (Math.random() - 0.5) * 6, true)
  }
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
    g.pushToast({ kind: 'info', emoji: ch.emoji, title: `Chapter ${st.chapter + 1}: ${ch.title}`, text: "Press J for Thorne's journal. Follow the golden light to find the next puzzle." })
    return
  }
  if (then === 'outro') {
    g.addCoins(ch.reward, `${ch.relic.name} found!`)
    g.pushToast({ kind: 'badge', emoji: ch.relic.emoji, title: `${ch.relic.name} found!`, text: ch.fact })
    const completed = [...st.completed, ch.id]
    if (st.chapter + 1 >= CHAPTERS.length) useStory.setState({ dialog: null, stage: 'finished', completed, bookOpen: true })
    else useStory.setState({ dialog: null, chapter: st.chapter + 1, stage: 'intro', base: null, seen: [], completed })
    return
  }
  useStory.setState({ dialog: null })
}

const busy = () => {
  const s = useGame.getState()
  return s.screen !== 'playing' || s.paused || s.roundComplete || !!s.chatWith || s.shopOpen || s.goodsCounter !== 0 || s.invOpen || s.binOpen || s.quiz !== null || s.bigMap || s.badgesOpen || !!s.carrying || cinematic.active || !!useStory.getState().openPuzzle
}

/** is every objective listed before this one finished? */
function blockerFor(ch: Chapter, key: PuzzleKey): string | null {
  for (const p of progressOf(ch)) {
    if (p.obj.kind === 'puzzle' && p.obj.puzzle === key) return null
    if (!p.done) return p.obj.text
  }
  return null
}

/** tell the world which puzzle is waiting, and keep the valley shut until its gate is solved */
function syncWorld() {
  const st = useStory.getState()
  const ch = CHAPTERS[st.chapter]
  const next = st.stage === 'active' && ch ? ch.objectives.find((o) => o.kind === 'puzzle' && !st.puzzles[o.puzzle]) : undefined
  const key = next?.kind === 'puzzle' ? next.puzzle : null
  storySite.key = key
  storySite.locked = key ? blockerFor(ch, key) : null

  const open = st.puzzles.canyonGateUnlocked || st.completed.includes('k6_valley')
  // only raise the barrier while the player is on the town side, so nobody gets trapped in the valley
  const shut = !open && player.z < GATE_BARRIER_Z - 1.2
  GATE_BARRIER.forEach((c, i) => {
    if (open) setDynamicObstacle(`valley-gate-${i}`, null)
    else if (shut) setDynamicObstacle(`valley-gate-${i}`, c)
  })
}

function tick() {
  syncWorld()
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
  if (s.stage !== p.stage || s.dialog !== p.dialog || s.ready !== p.ready || s.puzzles !== p.puzzles || s.openPuzzle !== p.openPuzzle || s.chapter !== p.chapter) tick()
})

/** the player pressed E at the puzzle the story is waiting for */
function usePuzzleSite() {
  syncWorld()
  const { key, locked } = storySite
  if (!key) return
  if (locked) {
    sfx('switch')
    useGame.getState().pushToast({ kind: 'info', emoji: '🔒', title: 'It will not budge yet', text: `First: ${locked}.` })
    return
  }
  useStory.setState({ openPuzzle: key })
}
if (typeof window !== 'undefined') window.addEventListener('eco-puzzle', usePuzzleSite)
