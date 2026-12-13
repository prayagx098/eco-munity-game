import { create } from 'zustand'
import { useGame, type Stats } from './gameStore'
import { api, guestPid, useAuth } from './auth'
import { ARCHAEOLOGY, BIN_SLOTS, GARDEN_PLOTS, GATE_BARRIER, GATE_BARRIER_Z, GUIDES, HOUSES, HEAPS, POND, TAPS, setDynamicObstacle, type GuideId } from './world'
import { cinematic, conversation, focus, player, triggerCinematic } from './sceneRegistry'
import { PUZZLE_KEYS, SITES, storySite, type Marker, type PuzzleKey } from './storySites'
import { PUZZLES, isSolved, move, needsCheck, startState } from './puzzles'
import { CHAPTERS, EPILOGUE, FINDER, PROLOGUE, type Chapter, type Line, type Obj, type Page } from './levels'
import { useSettings } from './settings'
import { guideGate } from './guideGate'
import { sfx } from '../audio/audio'

export { ACTS, CHAPTERS, FINDER, PROLOGUE } from './levels'
export type { Chapter, Line, Obj, Page } from './levels'

/**
 * Runs the story: which level you are on, what is left to do, the open puzzle and saving.
 * The words of the sixteen levels are in levels.ts and the puzzle rules in puzzles.ts.
 */

export interface Speaker {
  name: string
  emoji: string
  color: string
}

export const SPEAKERS: Record<string, Speaker> = {
  narrator: { name: 'Field Chronicle', emoji: '📜', color: '#d97706' },
  thorne: { name: "Prof. Arthur Thorne's journal", emoji: '🧭', color: '#f59e0b' },
  vance: { name: 'Dr. Evelyn Vance', emoji: '🔍', color: '#38bdf8' },
  kabir: { name: 'Mr. Kabir, keeper of the archive', emoji: '👴🏽', color: '#fbbf24' },
  joy: { name: 'Farmer Joy', emoji: '👨‍🌾', color: '#4ade80' },
  ada: { name: 'Ms. Ada', emoji: '👩‍🔬', color: '#22d3ee' },
  sam: { name: 'Ranger Sam', emoji: '🧢', color: '#a3e635' },
  lee: { name: 'Lifeguard Lee', emoji: '🛟', color: '#f87171' },
  nila: { name: 'Nila, keeper of the old grounds', emoji: '🧤', color: '#a3e635' },
}

export type PuzzleState = Record<PuzzleKey, boolean>

export const initialPuzzleState = Object.fromEntries(PUZZLE_KEYS.map((k) => [k, false])) as PuzzleState

/** 'return' is the walk back to the Archaeology Centre after the last level */
export type Stage = 'new' | 'intro' | 'active' | 'outro' | 'return' | 'finished'

interface Dialog {
  lines: Line[]
  i: number
  then: 'prologue' | 'intro' | 'outro' | 'epilogue' | 'none'
  /** who is standing in front of you; everyone else is on the phone */
  inPerson: GuideId[]
}

/** how a line reaches the player */
export type Setting = 'person' | 'phone' | 'journal' | 'scene'
export const settingOf = (d: Pick<Dialog, 'inPerson'>, who: string): Setting =>
  who === 'thorne' ? 'journal' : who === 'narrator' ? 'scene' : d.inPerson.includes(who as GuideId) ? 'person' : 'phone'

/** Dr. Vance leaves the Centre to join you in the valley once the Hall of Gears is done */
export const guideAtCentre = (id: GuideId, st: { completed: string[]; stage: Stage }) =>
  id === 'kabir' || id === 'nila' || !st.completed.includes('a11_gears') || st.stage === 'return' || st.stage === 'finished'

/** the puzzle being played right now (never saved) */
export interface Play {
  state: number[]
  /** wrong answers and moves made so far: they unlock the hints */
  misses: number
  moves: number
  openedAt: number
  hintsShown: number
  /** performance.now() of the last wrong answer, for the shake */
  missAt: number
  /** when the Singing Stones started playing their song */
  songAt: number
  /** the last move won the puzzle and the finish is about to play */
  winning: boolean
}

interface StoryState {
  chapter: number
  stage: Stage
  /** the player set the mission aside to play freely; nothing of it happens until they resume */
  paused: boolean
  /** the eco jobs THIS player has done for the current level (a friend's work never counts) */
  jobs: Partial<Record<keyof Stats, number>>
  /** places reached and journal pages picked up in this level */
  found: string[]
  completed: string[]
  dialog: Dialog | null
  /** the phone is ringing: the conversation waits until it is answered */
  ringing: { caller: string; dialog: Dialog } | null
  bookOpen: boolean
  puzzles: PuzzleState
  openPuzzle: PuzzleKey | null
  play: Play | null
  ready: boolean
  saved: 'loading' | 'saving' | 'saved' | 'offline' | 'error'
  setBook: (o?: boolean) => void
  advance: () => void
  skip: () => void
  restart: () => void
  pause: () => void
  resume: () => void
  answer: () => void
  later: () => void
  /** walk up to someone at the Archaeology Centre and talk */
  talkTo: (id: GuideId) => void
  open: (key: PuzzleKey) => void
  closePuzzle: () => void
  tap: (piece: number) => void
  check: () => void
  resetPuzzle: () => void
  replaySong: () => void
  showHint: () => void
  solvePuzzle: (key: PuzzleKey) => void
}

const DEFAULTS = {
  chapter: 0,
  stage: 'new' as Stage,
  paused: false,
  jobs: {} as StoryState['jobs'],
  found: [] as string[],
  completed: [] as string[],
  dialog: null,
  ringing: null as StoryState['ringing'],
  bookOpen: false,
  puzzles: { ...initialPuzzleState },
  openPuzzle: null as PuzzleKey | null,
  play: null as Play | null,
}

let snoozeUntil = 0

/** whether the player is in the middle of a mission right now (rather than just playing in the town) */
export const onMission = (st: { stage: Stage; paused: boolean }) => !st.paused && st.stage !== 'new' && st.stage !== 'finished'

/**
 * The people waiting to be talked to, if any. Before the first mission that is whoever found the clue, or the
 * archaeologists: a player may go to either one first.
 */
export function pendingMeet(st: { stage: Stage; chapter: number; paused?: boolean }): GuideId[] | null {
  if (st.paused) return null
  if (st.stage === 'new') return ['nila', 'vance', 'kabir']
  if (st.stage === 'return') return ['kabir', 'vance']
  return st.stage === 'intro' ? (CHAPTERS[st.chapter]?.meet ?? null) : null
}

/** what the people at the Centre say when you drop in for help */
function adviceFrom(id: GuideId): Line[] {
  const st = useStory.getState()
  const ch = CHAPTERS[st.chapter]
  if (st.stage === 'finished') return [{ who: id, text: 'The valley is alive again, {name}. Come and admire the cases whenever you like.' }]
  if (id === 'nila') {
    if (st.stage === 'intro' && st.chapter === 0) return [{ who: id, text: 'Have you told Dr. Vance and Mr. Kabir yet? The Archaeology Centre is beside the Town Plaza.' }]
    if (st.stage === 'active' && st.chapter === 0) return [{ who: id, text: 'The desk is right here, {name}. I have not touched the drums. I think that is a job for you.' }]
    return [{ who: id, text: 'Who would have thought one stuck rake could start all this? Go well, {name}.' }]
  }
  if (st.stage !== 'active' || !ch) return [{ who: id, text: 'Give me a moment to find my notes, {name}.' }]
  const next = progressOf(ch).find((p) => !p.done)?.obj
  const lines: Line[] = [
    { who: id, text: id === 'kabir' ? `Level ${st.chapter + 1}, "${ch.title}". Sit a moment and let us think it through.` : `Good to see you, {name}. How is "${ch.title}" going?` },
  ]
  if (next) lines.push({ who: id, text: `Your next job: ${next.text.replace(/\.$/, '')}.${next.where ? ` Try here: ${next.where}.` : ''}` })
  const puzzle = ch.objectives.find((o) => o.kind === 'puzzle')
  if (puzzle?.kind === 'puzzle' && !st.puzzles[puzzle.puzzle]) lines.push({ who: id, text: `About the machine itself, I would say this: ${PUZZLES[puzzle.puzzle].hints[0]}` })
  return lines
}

/** half-finished puzzles are kept while the game is open, so leaving one loses nothing */
const halfDone = new Map<PuzzleKey, number[]>()

/** seconds the Singing Stones take to sing the current round */
export function songSeconds(key: PuzzleKey | null, state: number[]) {
  const def = key ? PUZZLES[key] : null
  return def?.type === 'memory' && def.rounds[state[0]] ? 0.9 + def.rounds[state[0]].song.length * 0.75 : 0
}
export const SONG_LEAD = 0.9

/** how many of the three hints the player has earned the right to read */
export function hintsReady(play: Play, now = Date.now()) {
  const seconds = (now - play.openedAt) / 1000
  return [0, 1, 2].filter((i) => play.misses >= [1, 3, 5][i] || play.moves >= [12, 30, 55][i] || seconds >= [45, 100, 170][i]).length
}

const freshPlay = (key: PuzzleKey): Play => ({
  state: halfDone.get(key) ?? startState(PUZZLES[key]),
  misses: 0,
  moves: 0,
  openedAt: Date.now(),
  hintsShown: 0,
  missAt: 0,
  songAt: performance.now(),
  winning: false,
})

/** a short pause so the last piece can finish moving before the celebration */
function win(key: PuzzleKey) {
  setTimeout(() => {
    if (useStory.getState().openPuzzle === key) useStory.getState().solvePuzzle(key)
  }, 900)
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
  answer: () => {
    const r = get().ringing
    if (!r) return
    sfx('ui')
    set({ ringing: null, dialog: r.dialog })
  },
  later: () => {
    snoozeUntil = Date.now() + 30000
    set({ ringing: null })
    setTimeout(() => tick(), 30500)
  },
  talkTo: (id) => {
    if (get().dialog) return
    // coming to talk is also how you pick a paused mission back up
    if (get().paused) get().resume()
    const st = get()
    if (st.stage === 'new') {
      // whoever you speak to first, the finder or an archaeologist, can set the investigation going
      const atCentre = id !== 'nila'
      const lines = atCentre ? [...PROLOGUE, ...CHAPTERS[0].intro.slice(1)] : FINDER
      set({ ringing: null, dialog: { lines: fill(lines), i: 0, then: atCentre ? 'intro' : 'prologue', inPerson: atCentre ? ['kabir', 'vance'] : ['nila'] } })
      return
    }
    const waiting = pendingMeet(st)
    if (waiting?.includes(id)) {
      const lines = st.stage === 'return' ? EPILOGUE : CHAPTERS[st.chapter].intro
      set({ ringing: null, dialog: { lines: fill(lines), i: 0, then: st.stage === 'return' ? 'epilogue' : 'intro', inPerson: waiting } })
      return
    }
    set({ dialog: { lines: fill(adviceFrom(id)), i: 0, then: 'none', inPerson: [id] } })
  },
  pause: () => {
    if (!onMission(get()) || get().dialog) return
    get().closePuzzle()
    set({ paused: true, ringing: null })
    useGame.getState().pushToast({ kind: 'info', emoji: '⏸️', title: 'Mission paused', text: 'Play as long as you like. Resume from the mission card when you are ready.' })
  },
  resume: () => {
    if (!get().paused) return
    snoozeUntil = 0
    sfx('ui')
    set({ paused: false })
  },
  restart: () => {
    snoozeUntil = 0
    halfDone.clear()
    focus.active = false
    set({ ...DEFAULTS })
  },
  open: (key) => {
    if (get().paused) return
    const site = SITES[key]
    focus.active = true
    focus.x = site.x
    focus.y = site.height
    focus.z = site.z
    focus.view = site.view
    sfx('discover')
    set({ openPuzzle: key, play: freshPlay(key) })
  },
  closePuzzle: () => {
    const { openPuzzle, play } = get()
    if (openPuzzle && play) halfDone.set(openPuzzle, play.state)
    focus.active = false
    set({ openPuzzle: null, play: null })
  },
  tap: (piece) => {
    const { openPuzzle: key, play } = get()
    if (!key || !play || play.winning) return
    const def = PUZZLES[key]
    // the stones must finish singing before anyone sings back
    if (def.type === 'memory' && performance.now() < play.songAt + (SONG_LEAD + songSeconds(key, play.state)) * 1000 - 500) return
    const m = move(def, play.state, piece)
    if (m.blocked) return sfx('wrong')
    const next: Play = { ...play, state: m.state, moves: play.moves + 1 }
    if (m.miss) {
      next.misses++
      next.missAt = performance.now()
      if (def.type === 'memory') next.songAt = performance.now() + 700
      sfx('wrong')
    } else {
      sfx(def.type === 'jars' || def.type === 'pipes' ? 'water' : 'switch')
      if (def.type === 'memory' && m.state[0] !== play.state[0]) {
        next.songAt = performance.now() + 500
        sfx('correct')
      }
    }
    if (!needsCheck(def) && isSolved(def, m.state)) {
      next.winning = true
      win(key)
    }
    set({ play: next })
  },
  check: () => {
    const { openPuzzle: key, play } = get()
    if (!key || !play || play.winning) return
    if (isSolved(PUZZLES[key], play.state)) {
      set({ play: { ...play, winning: true } })
      win(key)
    } else {
      sfx('wrong')
      set({ play: { ...play, misses: play.misses + 1, missAt: performance.now() } })
    }
  },
  resetPuzzle: () => {
    const { openPuzzle: key, play } = get()
    if (!key || !play || play.winning) return
    sfx('switch')
    set({ play: { ...play, state: startState(PUZZLES[key]), songAt: performance.now() } })
  },
  replaySong: () => {
    const { play } = get()
    if (play) set({ play: { ...play, state: [play.state[0], 0], songAt: performance.now() } })
  },
  showHint: () => {
    const { play } = get()
    if (play) set({ play: { ...play, hintsShown: Math.min(hintsReady(play), play.hintsShown + 1) } })
  },
  solvePuzzle: (key) => {
    if (get().puzzles[key]) return
    const def = PUZZLES[key]
    const site = SITES[key]
    const shot = site.shot ?? [site.x, site.height, site.z]
    const calm = useSettings.getState().access.reducedMotion
    halfDone.delete(key)
    focus.active = false
    // the close-up must be running before the puzzle counts as solved, so the story dialogue waits for it
    triggerCinematic(shot, [5, 3.6, 5], calm ? 2 : (site.seconds ?? 5), def.solvedTitle, def.solvedText, () => queueMicrotask(tick))
    set((s) => ({ openPuzzle: null, play: null, puzzles: { ...s.puzzles, [key]: true } }))
    sfx('discover')
    sfx('fanfare')
  },
}))

const persisted = (s: StoryState) => ({
  chapter: s.chapter,
  stage: s.stage,
  paused: s.paused,
  jobs: s.jobs,
  found: s.found,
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

export const pageId = (ch: Chapter, i: number) => `${ch.id}:page${i}`
const reachId = (ch: Chapter, id: string) => `${ch.id}:${id}`

export interface ObjProgress {
  obj: Obj
  have: number
  need: number
  done: boolean
}

export function progressOf(ch: Chapter, st = useStory.getState()): ObjProgress[] {
  return ch.objectives.map((obj) => {
    let have = 0
    let need = 1
    if (obj.kind === 'stat') {
      need = obj.n
      have = Math.max(0, Math.min(need, st.jobs[obj.stat] ?? 0))
    } else if (obj.kind === 'pages') {
      need = obj.pages.length
      have = obj.pages.filter((_, i) => st.found.includes(pageId(ch, i))).length
    } else if (obj.kind === 'puzzle') have = st.puzzles[obj.puzzle] ? 1 : 0
    else have = st.found.includes(reachId(ch, obj.id)) ? 1 : 0
    return { obj, have, need, done: have >= need }
  })
}

/** the journal pages of a level, with whether each has been picked up */
export function pagesOf(ch: Chapter, found = useStory.getState().found, done = false): (Page & { got: boolean })[] {
  return ch.objectives.flatMap((o) => (o.kind === 'pages' ? o.pages.map((p, i) => ({ ...p, got: done || found.includes(pageId(ch, i)) })) : []))
}
/** the level that a puzzle belongs to */
export const chapterOfPuzzle = (key: PuzzleKey) => CHAPTERS.find((c) => c.objectives.some((o) => o.kind === 'puzzle' && o.puzzle === key))

/** testing only (?hack in the address): finish one task of the current mission, or all of them, without doing it */
export function hackComplete(id?: string) {
  const st = useStory.getState()
  if (st.paused) return
  if (st.stage !== 'active') {
    // waiting for a talk or a call: have it, and skip to the end
    if (pendingMeet(st)) st.talkTo('kabir')
    else if (st.ringing) st.answer()
    else if (!st.dialog && st.stage === 'intro') useStory.setState({ dialog: { lines: fill(CHAPTERS[st.chapter].intro), i: 0, then: 'intro', inPerson: [] } })
    useStory.getState().skip()
    return
  }
  const ch = CHAPTERS[st.chapter]
  for (const o of ch.objectives) {
    if (id && o.id !== id) continue
    const now = useStory.getState()
    if (o.kind === 'stat') useStory.setState({ jobs: { ...now.jobs, [o.stat]: o.n } })
    else if (o.kind === 'reach') useStory.setState({ found: [...new Set([...now.found, reachId(ch, o.id)])] })
    else if (o.kind === 'pages') useStory.setState({ found: [...new Set([...now.found, ...o.pages.map((_, i) => pageId(ch, i))])] })
    else {
      if (now.openPuzzle) now.closePuzzle()
      useStory.getState().solvePuzzle(o.puzzle)
    }
  }
}

/** make sure the town has enough of whatever the current level asks for, so nobody can get stuck */
function ensureSupplies(ch: Chapter) {
  for (const p of progressOf(ch)) if (!p.done && p.obj.kind === 'stat') useGame.getState().requestSupplies(p.obj.stat, p.need - p.have)
}

/** count an eco job this player has just done towards the current level */
function countMyJob(e: Event) {
  const st = useStory.getState()
  if (st.stage !== 'active' || st.paused) return
  const done = (e as CustomEvent<Partial<Stats>>).detail
  const jobs = { ...st.jobs }
  let changed = false
  for (const o of CHAPTERS[st.chapter].objectives) {
    if (o.kind !== 'stat' || !done[o.stat]) continue
    const next = Math.min(o.n, (jobs[o.stat] ?? 0) + (done[o.stat] ?? 0))
    if (next !== jobs[o.stat]) {
      jobs[o.stat] = next
      changed = true
    }
  }
  if (changed) useStory.setState({ jobs })
}

function finishDialog(then: Dialog['then']) {
  const st = useStory.getState()
  const g = useGame.getState()
  const ch = CHAPTERS[st.chapter]
  if (then === 'epilogue') {
    useStory.setState({ dialog: null, stage: 'finished', bookOpen: true })
    g.pushToast({ kind: 'badge', emoji: '🏆', title: 'Master Explorer!', text: 'You finished all sixteen levels of the Lost Chronicles.' })
    return
  }
  if (then === 'prologue') {
    useStory.setState({ dialog: null, stage: 'intro' })
    return
  }
  if (then === 'intro') {
    useStory.setState({ dialog: null, stage: 'active', jobs: {}, found: [] })
    ensureSupplies(ch)
    g.pushToast({ kind: 'info', emoji: ch.emoji, title: `Level ${st.chapter + 1}: ${ch.title}`, text: "Your next stop is marked on the map. Press J for Thorne's journal." })
    return
  }
  if (then === 'outro') {
    g.addCoins(ch.reward, `${ch.relic.name} found!`)
    g.pushToast({ kind: 'badge', emoji: ch.relic.emoji, title: `${ch.relic.name} found!`, text: ch.fact })
    const completed = [...st.completed, ch.id]
    if (st.chapter + 1 >= CHAPTERS.length) useStory.setState({ dialog: null, stage: 'return', completed })
    else useStory.setState({ dialog: null, chapter: st.chapter + 1, stage: 'intro', jobs: {}, found: [], completed })
    return
  }
  useStory.setState({ dialog: null })
}

const busy = () => {
  const s = useGame.getState()
  return s.screen !== 'playing' || s.paused || s.roundComplete || !!s.chatWith || s.shopOpen || s.goodsCounter !== 0 || s.invOpen || s.labOpen || s.workshopOpen || s.binOpen || s.quiz !== null || s.bigMap || s.badgesOpen || !!s.carrying || cinematic.active || !!useStory.getState().openPuzzle
}

/** is every objective listed before this puzzle finished? */
function blockerFor(ch: Chapter, key: PuzzleKey): string | null {
  for (const p of progressOf(ch)) {
    if (p.obj.kind === 'puzzle' && p.obj.puzzle === key) return null
    if (!p.done) return p.obj.text
  }
  return null
}

export const GATE_LEVEL = 'a07_gate'

/** has this player opened the way into the valley? Each player's bridge comes down in their own game */
export const valleyOpen = (st: { puzzles: PuzzleState; completed: string[] }) => st.puzzles.gate || st.completed.includes(GATE_LEVEL)

type Spot = { x: number; z: number }
const nearestOf = <T extends Spot>(list: T[]): T | null => [...list].sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null

const JOB_ICONS: Partial<Record<keyof Stats, string>> = { sorted: '🧴', watered: '💧', trees: '🌱', pondCleaned: '🎣', tapsFixed: '🔧', lightsOff: '💡', turned: '🪱', rode: '🚲' }

/** where in town the nearest chance to do this eco job is */
function jobSpot(stat: keyof Stats): Spot | null {
  const g = useGame.getState()
  const mid = (r: { x0: number; x1: number; z0: number; z1: number }) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })
  switch (stat) {
    case 'sorted':
      return nearestOf<Spot>(g.carrying?.kind === 'trash' ? BIN_SLOTS : g.trash.filter((t) => !t.inPond))
    case 'pondCleaned':
      if (g.carrying?.kind === 'trash') return nearestOf(BIN_SLOTS)
      return nearestOf(g.trash.filter((t) => t.inPond)) ?? { x: POND.x, z: POND.z + POND.r + 1.4 }
    case 'watered':
      return nearestOf(GARDEN_PLOTS.filter((p) => (g.plots[p.id] ?? 0) >= 60).map(mid)) ?? mid(GARDEN_PLOTS[0])
    case 'trees':
      return nearestOf(g.saplings.filter((p) => !p.planted))
    case 'tapsFixed':
      return nearestOf(TAPS.filter((t) => g.leaks[t.id]))
    case 'lightsOff':
      return nearestOf(HOUSES.filter((h) => g.lights[h.id]).map((h) => ({ x: h.door[0], z: h.door[1] })))
    case 'turned':
      return nearestOf(HEAPS.filter((h) => g.heaps[h.id]))
    case 'rode':
      return nearestOf(g.vehicles)
    default:
      return null
  }
}

/** the mission markers for the map: where to go next, and any other places that would also help */
function markersFor(st: StoryState, ch: Chapter | undefined, prog: ObjProgress[]): { beacon: Marker | null; others: Marker[] } {
  const none = { beacon: null, others: [] as Marker[] }
  if (st.paused || st.stage === 'finished') return none
  const centre: Marker = { x: (GUIDES[0].x + GUIDES[1].x) / 2, z: ARCHAEOLOGY.z0 + 3.6, icon: 'A', label: 'Archaeology Centre' }
  if (st.stage === 'new') {
    const nila = GUIDES.find((g) => g.id === 'nila')!
    const both: Marker[] = [centre, { x: nila.x, z: nila.z, icon: '?', label: 'Nila has found something' }]
    const beacon = nearestOf(both)!
    return { beacon, others: both.filter((m) => m !== beacon) }
  }
  if (pendingMeet(st)) return { beacon: centre, others: [] }
  if (st.stage !== 'active' || !ch) return none

  const list: Marker[] = []
  const first = prog.find((p) => !p.done && p.obj.kind !== 'stat')?.obj
  if (first?.kind === 'pages') {
    first.pages.forEach((p, i) => {
      if (!st.found.includes(pageId(ch, i))) list.push({ x: p.x, z: p.z, icon: '📜', label: 'Journal page' })
    })
    const near = nearestOf(list)
    if (near) list.unshift(...list.splice(list.indexOf(near), 1))
  } else if (first?.kind === 'reach') list.push({ x: first.x, z: first.z, icon: '★', label: first.text })
  else if (first?.kind === 'puzzle' && !storySite.locked) list.push({ ...SITES[first.puzzle], icon: SITES[first.puzzle].emoji, label: SITES[first.puzzle].label })
  for (const p of prog) {
    if (p.done || p.obj.kind !== 'stat') continue
    const spot = jobSpot(p.obj.stat)
    if (spot) list.push({ x: spot.x, z: spot.z, icon: JOB_ICONS[p.obj.stat] ?? '★', label: p.obj.text })
  }
  return { beacon: list[0] ?? null, others: list.slice(1) }
}

/** tell the world what the story is waiting for, and keep the valley shut until its gate is solved */
function syncWorld() {
  const st = useStory.getState()
  const ch = CHAPTERS[st.chapter]
  const prog = st.stage === 'active' && !st.paused && ch ? progressOf(ch) : []
  const nextPuzzle = prog.find((p) => p.obj.kind === 'puzzle' && !p.done)?.obj
  const key = nextPuzzle?.kind === 'puzzle' ? nextPuzzle.puzzle : null
  storySite.key = key
  storySite.locked = key ? blockerFor(ch, key) : null
  storySite.meet = pendingMeet(st)
  const { beacon, others } = markersFor(st, ch, prog)
  storySite.beacon = beacon
  storySite.others = others

  const open = valleyOpen(st)
  // only raise the barrier while the player is on the town side, so nobody gets trapped in the valley
  const shut = !open && player.z < GATE_BARRIER_Z - 1.2
  GATE_BARRIER.forEach((c, i) => {
    if (open) setDynamicObstacle(`valley-gate-${i}`, null)
    else if (shut) setDynamicObstacle(`valley-gate-${i}`, c)
  })
}

/** pick up journal pages and notice arrivals as the player walks */
function explore() {
  const st = useStory.getState()
  const g = useGame.getState()
  if (st.stage !== 'active' || st.paused || g.screen !== 'playing' || st.dialog) return
  const ch = CHAPTERS[st.chapter]
  for (const o of ch.objectives) {
    if (o.kind === 'pages') {
      for (let i = 0; i < o.pages.length; i++) {
        const p = o.pages[i]
        const id = pageId(ch, i)
        if (useStory.getState().found.includes(id) || Math.hypot(p.x - player.x, p.z - player.z) > 1.7) continue
        useStory.setState((s) => ({ found: [...s.found, id] }))
        sfx('discover')
        g.pushToast({ kind: 'badge', emoji: '📜', title: 'Journal page found', text: p.text })
      }
    } else if (o.kind === 'reach') {
      const id = reachId(ch, o.id)
      if (!useStory.getState().found.includes(id) && Math.hypot(o.x - player.x, o.z - player.z) <= o.r) useStory.setState((s) => ({ found: [...s.found, id] }))
    }
  }
}

function tick() {
  syncWorld()
  const g = useGame.getState()
  if (g.screen !== 'playing') return
  const st = useStory.getState()
  if (!st.ready || st.paused) return
  if (st.stage === 'active' && progressOf(CHAPTERS[st.chapter]).every((p) => p.done)) useStory.setState({ stage: 'outro' })
  const now = useStory.getState()
  if (now.dialog || now.ringing || busy()) return
  // conversations at the Centre wait until the player walks over and starts them
  if (pendingMeet(now)) return
  if (now.stage !== 'intro' && now.stage !== 'outro') return
  const lines = fill(now.stage === 'intro' ? CHAPTERS[now.chapter].intro : CHAPTERS[now.chapter].outro)
  const dialog: Dialog = { lines, i: 0, then: now.stage === 'intro' ? 'intro' : 'outro', inPerson: [] }
  // what you have just seen or read can follow straight on; a person who is somewhere else has to ring first
  const caller = lines.find((l) => settingOf(dialog, l.who) === 'phone')?.who
  if (now.stage === 'outro' && settingOf(dialog, lines[0].who) !== 'phone') useStory.setState({ dialog })
  else if (!caller) useStory.setState({ dialog })
  else if (Date.now() >= snoozeUntil) useStory.setState({ ringing: { caller, dialog } })
}

/** tell the camera and the characters when a conversation is going on */
function staging(s: StoryState) {
  const d = s.dialog
  const line = d?.lines[d.i]
  if (!d || !line) {
    if (conversation.story) {
      conversation.story = false
      conversation.mode = 'none'
    }
    return
  }
  const setting = settingOf(d, line.who)
  conversation.story = true
  conversation.speaker = line.who
  const guide = GUIDES.find((g) => g.id === (setting === 'person' ? line.who : d.inPerson[0]))
  if (guide) {
    conversation.mode = 'talk'
    conversation.x = guide.x
    conversation.z = guide.z
  } else conversation.mode = setting === 'phone' ? 'phone' : 'none'
}

if (typeof window !== 'undefined') {
  queueMicrotask(() => {
    useGame.subscribe(tick)
  })
  window.addEventListener('eco-my-job', countMyJob)
  window.setInterval(explore, 200)
  // the markers follow you as you walk
  window.setInterval(() => useGame.getState().screen === 'playing' && syncWorld(), 700)
  window.setInterval(() => {
    const st = useStory.getState()
    if (st.stage === 'active' && !st.paused && useGame.getState().screen === 'playing') ensureSupplies(CHAPTERS[st.chapter])
  }, 6000)
}
useStory.subscribe((s, p) => {
  if (s.dialog !== p.dialog) staging(s)
  if (s.stage !== p.stage || s.dialog !== p.dialog || s.ready !== p.ready || s.puzzles !== p.puzzles || s.found !== p.found || s.openPuzzle !== p.openPuzzle || s.chapter !== p.chapter || s.paused !== p.paused || s.jobs !== p.jobs) tick()
})

/** the player pressed E at the puzzle the story is waiting for */
function usePuzzleSite(e: Event) {
  const target = (e as CustomEvent<{ id?: string }>).detail?.id
  syncWorld()
  if (target === 'kabir' || target === 'vance' || target === 'nila') return useStory.getState().talkTo(target)
  const { key, locked } = storySite
  if (!key) return
  if (locked) {
    sfx('switch')
    useGame.getState().pushToast({ kind: 'info', emoji: '🔒', title: 'It will not budge yet', text: `First: ${locked}.` })
    return
  }
  useStory.getState().open(key)
}
if (typeof window !== 'undefined') window.addEventListener('eco-puzzle', usePuzzleSite)
guideGate.present = (id) => guideAtCentre(id, useStory.getState())
