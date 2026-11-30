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
 * THE LOST CHRONICLES OF THORNE: SECRETS OF THE SUNKEN SANCTUARY
 *
 * Decades ago the environmental explorer Professor Arthur Thorne disappeared into the mountain ranges while
 * seeking the Sunken Sanctuary of the Ancients, a lost civilization that lived in geothermal, solar and water
 * harmony with zero emissions. The player follows his field journal through seven chapters.
 *
 * Every chapter has eco jobs and a puzzle that has to be worked out (see puzzles.ts).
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
  narrator: { name: 'Field Chronicle', emoji: '📜', color: '#d97706' },
  thorne: { name: "Prof. Arthur Thorne's journal", emoji: '🧭', color: '#f59e0b' },
  vance: { name: 'Dr. Evelyn Vance', emoji: '🔍', color: '#38bdf8' },
  joy: { name: 'Farmer Joy', emoji: '👨‍🌾', color: '#4ade80' },
  ada: { name: 'Ms. Ada', emoji: '👩‍🔬', color: '#22d3ee' },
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
  { who: 'narrator', text: "Decades ago, the environmental explorer Professor Arthur Thorne walked into the mountain ranges to find the Sunken Sanctuary of the Ancients. He never came back." },
  { who: 'vance', text: "{name}? I'm Dr. Evelyn Vance. I have searched for Thorne for years, and at last I have a lead. It starts right here, at CYBERSQUARE." },
  { who: 'vance', text: "The Ancients ran a whole civilization on the heat of the earth, the light of the sun and the flow of water, with no smoke at all. Thorne believed we could learn how." },
  { who: 'vance', text: "His trail is full of riddles and old machines. I need sharp eyes, a clear head and someone who will look after the places we search. Are you in?" },
]

export const CHAPTERS: Chapter[] = [
  {
    id: 'ch1_journal',
    title: "The Scholar's Secret",
    emoji: '📓',
    relic: { name: "Thorne's Field Journal", emoji: '📓', color: '#d97706' },
    intro: [
      { who: 'vance', text: "Thorne's last postcard says: \"Where young scholars read, look beneath your feet.\" He meant the old library floorboards at CYBERSQUARE." },
      { who: 'vance', text: "There is a hatch by the porch, buried in soot and rubbish. Clear it by sorting 5 pieces of litter, and let's see what is underneath." },
    ],
    objectives: [
      { id: "sort", kind: "stat", stat: "sorted", n: 5, text: "Clear the soot and litter: sort 5 pieces", where: "Town Plaza and paths" },
      { id: "desk", kind: "puzzle", puzzle: "deskInspected", text: "Open Thorne's secret study desk", where: "Floorboard hatch by the CYBERSQUARE porch" },
    ],
    outro: [
      { who: 'narrator', text: "The desk clicks open. Inside lies a leather journal, and on its first page, a diagram of the sun above the Town Plaza." },
      { who: 'thorne', text: "The Ancients did not fight nature. They read it. Begin where four guardians watch the sun." },
      { who: 'vance', text: "His Field Journal! {name}, thirty years of work, and you opened it." },
    ],
    fact: "The Sun is a star. Its light powers the water cycle, feeds every plant and can make electricity with solar panels.",
    reward: 50,
  },
  {
    id: 'ch2_meridian',
    title: "The Sun-Dagger Meridian",
    emoji: '☀️',
    relic: { name: "The Meridian Sun-Disc", emoji: '☀️', color: '#eab308' },
    intro: [
      { who: 'thorne', text: "Eagle, Turtle, Fox and Owl guard the plaza. Line their dials up with the noon sun, and the meridian will give up its disc." },
      { who: 'vance', text: "Their gear tracks run under the plaza and they are bone dry. The old pipes come from the garden, so watering the crops will loosen them." },
    ],
    objectives: [
      { id: "water", kind: "stat", stat: "watered", n: 2, text: "Water 2 garden crops to loosen the gear tracks", where: "Community Garden" },
      { id: "pillars", kind: "puzzle", puzzle: "meridianSolved", text: "Rotate the four stone guardians to match the sun", where: "Town Plaza" },
    ],
    outro: [
      { who: 'narrator', text: "A blade of sunlight falls across the pedestal, and the Meridian Sun-Disc rises out of the stone." },
      { who: 'thorne', text: "The disc points north-east. There the Sentinel keeps the Astrolabe, deep among the pines." },
      { who: 'vance', text: "A sun-dagger! The Ancients told the seasons with nothing but light and shadow." },
    ],
    fact: "At noon the sun is highest and shadows are shortest. In the northern part of the world those shadows point north.",
    reward: 60,
  },
  {
    id: 'ch3_sentinel',
    title: "The Sentinel of the Pines",
    emoji: '🌲',
    relic: { name: "The Jade Astrolabe", emoji: '🧭', color: '#10b981' },
    intro: [
      { who: 'thorne', text: "Follow the roots north-east. The hollow Sentinel holds a stone chest, and it will not let go while the ground around it is starving." },
      { who: 'sam', text: "He is right about the ground, {name}. These roots are squeezing that chest because the soil is washing away. Plant two saplings and give it something to hold." },
    ],
    objectives: [
      { id: "trees", kind: "stat", stat: "trees", n: 2, text: "Plant 2 saplings to ease the root pressure", where: "Pine Forest" },
      { id: "sentinel", kind: "puzzle", puzzle: "sentinelOpened", text: "Open the Sentinel Stone Chest", where: "Pine Forest, north-east" },
    ],
    outro: [
      { who: 'narrator', text: "The roots loosen their grip and slide back. In the hollow chest rests a ring of green stone and brass: the Jade Astrolabe." },
      { who: 'thorne', text: "The Astrolabe reads water the way sailors read stars. It says the old aqueduct still sleeps beneath the Duck Pond." },
      { who: 'sam', text: "Would you look at that. The forest handed it over." },
    ],
    fact: "Tree roots hold soil in place and help rain soak into the ground, instead of rushing away over the surface.",
    reward: 70,
  },
  {
    id: 'ch4_sluice',
    title: "The Submerged Sluice",
    emoji: '🗝️',
    relic: { name: "The Sunken Aqueduct Key", emoji: '🗝️', color: '#06b6d4' },
    intro: [
      { who: 'thorne', text: "The Ancients moved water with nothing but gravity. Their sluice at the pond weir still works, if the water can reach it." },
      { who: 'ada', text: "It can't. Sunken rubbish has jammed the weir, and a leaking tap is stealing the pressure. Fix both, then try the bronze lever." },
    ],
    objectives: [
      { id: "pond", kind: "stat", stat: "pondCleaned", n: 2, text: "Clear 2 pieces of sunken rubbish from the pond", where: "Duck Pond Park" },
      { id: "tap", kind: "stat", stat: "tapsFixed", n: 1, text: "Fix 1 leaking tap", where: "Around town" },
      { id: "sluice", kind: "puzzle", puzzle: "sluiceOpened", text: "Free the bronze sluice lever and pull it", where: "Duck Pond weir" },
    ],
    outro: [
      { who: 'narrator', text: "The lever swings. Clear water pours through the stone aqueduct for the first time in decades, and washes a bronze key out of its hiding place." },
      { who: 'thorne', text: "If water runs again, take the Key to the eastern sea. My map to the valley is not written in ink." },
      { who: 'ada', text: "No pump, no engine, no fuel. Just a slope and a very clever design." },
    ],
    fact: "Gravity-fed aqueducts carried fresh water to ancient cities without pumps or fuel.",
    reward: 80,
  },
  {
    id: 'ch5_mirror',
    title: "The Sea-Cave Catacombs",
    emoji: '🪨',
    relic: { name: "The Canyon Glyph Tablet", emoji: '🪨', color: '#f97316' },
    intro: [
      { who: 'thorne', text: "In the sea cave at Sunset Beach my glyphs sleep in the dark. Wake them with sunlight, never with fire." },
      { who: 'lee', text: "A cave on my beach with a big bronze reflector out front? I thought it was junk! Ride over on a cycle or scooter, no engine smoke by the sea." },
    ],
    objectives: [
      { id: "ride", kind: "stat", stat: "rode", n: 1, text: "Ride a Solar Cycle or Scooter", where: "Any purple vehicle stand" },
      { id: "beach", kind: "zone", zone: "beach", text: "Travel to Sunset Beach", where: "East side of town" },
      { id: "mirror", kind: "puzzle", puzzle: "beachMirrorAligned", text: "Align the bronze reflector with the sea cave", where: "Sea cave, south end of Sunset Beach" },
    ],
    outro: [
      { who: 'narrator', text: "Sunlight pours into the sea cave. Glyphs blaze to life along the wall, and a carved tablet slides out of the rock." },
      { who: 'thorne', text: "The Tablet opens the Monolith at the Canyon Pass, south beyond Whispering Woods. I crossed there once. I did not hurry back." },
      { who: 'vance', text: "\"I did not hurry back\"... {name}, he found it. He really found it!" },
    ],
    fact: "Mirrors and light tubes can carry daylight into dark rooms, so lamps can stay switched off during the day.",
    reward: 90,
  },
  {
    id: 'ch6_canyon',
    title: "Crossing into The Ancient Valley",
    emoji: '⛰️',
    relic: { name: "The Core Keystone", emoji: '💎', color: '#8b5cf6' },
    intro: [
      { who: 'vance', text: "This is it: the Great Canyon Pass. No one has crossed since Thorne. I'll stay with you on the radio." },
      { who: 'thorne', text: "The Monolith lowers the bridge for those who understand which powers last. Beyond it, the Hall of Gears guards the Keystone." },
    ],
    objectives: [
      { id: "canyon", kind: "zone", zone: "canyon", text: "Journey south to the Great Canyon Pass", where: "Past Whispering Woods" },
      { id: "gate", kind: "puzzle", puzzle: "canyonGateUnlocked", text: "Set the Glyph Tablet in the Monolith to lower the bridge", where: "Canyon Gate Monolith" },
      { id: "gears", kind: "puzzle", puzzle: "gearsSolved", text: "Balance the twin pressure plates", where: "Hall of Gears, in the Ancient Valley" },
    ],
    outro: [
      { who: 'narrator', text: "Both plates settle level. The great stone gears turn, and the Core Keystone rises into the light." },
      { who: 'thorne', text: "I carried the Keystone as far as the Solarium once. The core would not wake for one tired man. I put it back for whoever came next." },
      { who: 'vance', text: "For whoever came next... that's you, {name}. The Sanctuary is straight ahead." },
    ],
    fact: "Gears pass turning force from one wheel to another. For centuries, falling water turned gears to grind grain and run workshops.",
    reward: 120,
  },
  {
    id: 'ch7_solarium',
    title: "Awakening the Sunken Sanctuary",
    emoji: '✨',
    relic: { name: "The Solarium Core", emoji: '✨', color: '#ec4899' },
    intro: [
      { who: 'thorne', text: "Heat from below, light from above, water between. Place the Keystone and show that you understand all three." },
      { who: 'vance', text: "The grand courtyard, right at the heart of the ruins. Step in, {name}." },
    ],
    objectives: [
      { id: "sanctuary", kind: "zone", zone: "sanctuary", text: "Enter the Sunken Sanctuary courtyard", where: "Heart of the Ancient Valley" },
      { id: "core", kind: "puzzle", puzzle: "solariumCoreActivated", text: "Place the Keystone on the Solarium Core Pedestal", where: "Centre of the courtyard" },
    ],
    outro: [
      { who: 'narrator', text: "The Keystone locks home. Brass and jade rings spin, geothermal geysers leap from the stone, and clean light rolls across the whole valley." },
      { who: 'narrator', text: "Behind a loose stone in the pedestal waits one last page, written in an unsteady hand." },
      { who: 'thorne', text: "If the rings are turning, then someone did what I could not do alone. I did not die in these mountains. I stayed for years and mended what I could, then walked on to the next dry valley." },
      { who: 'thorne', text: "Do not guard this place like treasure. Open it. Teach it. A sanctuary that only one person knows is already lost." },
      { who: 'vance', text: "He was never lost. He was working. And now the whole town is going to hear how this was done, starting with you, {name}." },
    ],
    fact: "Geothermal power uses heat from inside the Earth. It works day and night, in any weather, with very little pollution.",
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
    const shot = site.shot ?? [site.x, 1.2, site.z]
    const calm = useSettings.getState().access.reducedMotion
    // the close-up must be running before the puzzle counts as solved, so the story dialogue waits for it
    triggerCinematic(shot, [5, 3.6, 5], calm ? 1.8 : (site.seconds ?? 4.2), def.solvedTitle, def.solvedText, () => queueMicrotask(tick))
    set((s) => ({ openPuzzle: null, puzzles: { ...s.puzzles, [key]: true } }))
    sfx('discover')
    sfx('fanfare')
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

  const open = st.puzzles.canyonGateUnlocked || st.completed.includes('ch6_canyon')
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
