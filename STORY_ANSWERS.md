# Story answers (for testing only — keep away from players)

All 16 answers were generated from the game's puzzle rules and checked against them.

## Quick tricks

- **Test buttons:** add `?hack` to the game's address (works on the live game too). Hover over a task on the mission card and press **Complete**, or use **Complete mission** at the top of the card. `?hack` also gives 2,000 points.
- **Skip ahead (development only):** run `npm run dev`, open the game with `?debug` in the address, paste the script below into the browser console, then type `journey(8)` to jump to level 8, or `journey()` to finish the story. It changes your saved progress, so use a guest or a test account.
- **Talk faster:** **Space** moves a conversation on, **Esc** skips it.
- **Puzzle keys:** **1–9** press the panel buttons, **R** resets, **Enter** pulls the lock.
- **Start again:** open the journal (**J**) → **Restart chronicle**.
- The answers below assume the puzzle is at its start. Press **R** first.
- Finish the jobs listed for a level before its puzzle: it stays locked until then. The map marker shows where to go.

```js
window.journey = async (level = 99) => {
  const S = await import('/src/state/story.ts')
  const R = await import('/src/state/sceneRegistry.ts')
  const st = () => S.useStory.getState()
  for (let i = 0; i < 2000; i++) {
    const s = st()
    if (s.stage === 'finished' || (s.chapter + 1 >= level && s.stage === 'active')) break
    eco.setState({ carrying: null })
    if (R.cinematic.active) R.cinematic.elapsed = R.cinematic.duration
    else if (s.openPuzzle) s.closePuzzle()
    else if (s.paused) s.resume()
    else if (s.ringing) s.answer()
    else if (s.dialog) s.skip()
    else if (S.pendingMeet(s)) s.talkTo('kabir')
    else if (s.stage === 'active') {
      const ch = S.CHAPTERS[s.chapter]
      for (const o of ch.objectives) {
        if (o.kind === 'stat') eco.getState().applyResult({ stat: { [o.stat]: o.n } })
        if (o.kind === 'reach') S.useStory.setState((x) => ({ found: [...x.found, `${ch.id}:${o.id}`] }))
        if (o.kind === 'pages') S.useStory.setState((x) => ({ found: [...x.found, ...o.pages.map((_, n) => S.pageId(ch, n))] }))
        if (o.kind === 'puzzle') st().solvePuzzle(o.puzzle)
      }
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  const s = st()
  console.log(s.stage === 'finished' ? 'Journey complete' : `Now at level ${s.chapter + 1} (${s.stage})`)
}
```

## In the live game

The `journey()` script above does **not** work on the published game. Use this one instead:

1. Open the live game in a computer browser and sign in with a **test account** (or play as guest). Wait until you are in the town.
2. Open the console (Mac: ⌥⌘J in Chrome, Windows: Ctrl+Shift+J).
3. Change the number on the last line to the level you want, paste the whole script and press Enter. If Chrome refuses the paste, type `allow pasting` first.
4. The page reloads on that level. Answer the phone (**F**) or go to the Archaeology Centre, then do the jobs and the puzzle as below.

It **replaces that account's story progress**. It only skips to the start of a level; it does not solve anything.

```js
(async (level) => {
  const ids = ['cipher', 'meridian', 'sentinel', 'sluice', 'seacave', 'singing', 'gate', 'towers', 'gardens', 'mural', 'gears', 'echo', 'stars', 'aqueduct', 'crystal', 'solarium'].map((n, i) => `a${String(i + 1).padStart(2, '0')}_${n}`)
  const keys = ['desk', 'meridian', 'sentinel', 'sluice', 'mirror', 'singing', 'gate', 'towers', 'jars', 'mural', 'gears', 'echo', 'stars', 'aqueduct', 'crystal', 'solarium']
  const done = level - 1
  const state = { chapter: level - 1, stage: 'intro', paused: false, jobs: {}, found: [], completed: ids.slice(0, done), puzzles: Object.fromEntries(keys.map((k, i) => [k, i < done])) }
  const seen = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /\/api\/(me|story)/.test(n))
  if (!seen) return console.log('Sign in and wait for the game to load, then run this again.')
  const token = localStorage.getItem('eco-munity-token')
  const path = token ? '/api/me/story' : `/api/story?pid=${encodeURIComponent(localStorage.getItem('eco-munity-pid'))}`
  const reply = await fetch(new URL(seen).origin + path, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ state }) })
  if (!reply.ok) return console.log('Could not save:', reply.status)
  window.fetch = () => new Promise(() => {}) // stops the open game saving over it as the page reloads
  location.reload()
})(8) // <- the level you want, 1 to 16
```

## Level 1: The Scholar's Secret

**Start:** Talk to **Nila** (?) or the archaeologists (A).

- Clear litter while you search: sort 2 pieces — *Town Plaza and the paths around it*
- Find the 3 torn pages — *Around the middle of town*
- **Puzzle:** The Cipher Drums — *Old School Library, north-west corner*

**Word: RIVER**. Taps from the start: drum 1 ×2, drum 2 ×3, drum 3 ×3, drum 4 ×4, drum 5 ×4.

Then press **Pull the lock**.

## Level 2: The Sun-Dagger Meridian

**Start:** Answer the phone (**F**) or read the journal.

- Help Farmer Joy: water 1 crop, and Joy will show you the old path — *Community Garden*
- Find Thorne's 3 notes on the guardians — *Garden, park and Maple Street*
- **Puzzle:** The Sun-Dagger Meridian — *Sunwatch Hill, north-east corner*

Target: Eagle = East, Turtle = North, Fox = South, Owl = West.

Taps from the start, in this order: Eagle ×3 → Turtle ×3 → Fox ×2 → Owl ×3.

Then press **Pull the lock**.

## Level 3: The Sentinel of the Pines

**Start:** Answer the phone (**F**) or read the journal.

- Plant a sapling to hold the soil — *Pine Forest*
- Find Thorne's 2 forest notes — *Pine Forest*
- **Puzzle:** The Seven Root Stones — *The Sentinel Stone, Pine Forest*

Tap in this order: Seed → Sprout → Young tree → Great tree → Fallen log → Fungi → Rich soil.

## Level 4: The Submerged Sluice

**Start:** Answer the phone (**F**) or read the journal.

- Fix 1 leaking tap — *Around town*
- **Puzzle:** The Water Table — *The Old Waterworks, far south-east*

Tap these stones (number = how many times):

- Row 1: column 1 ×1, column 2 ×2
- Row 2: column 2 ×1, column 3 ×2, column 4 ×3
- Row 3: column 1 ×2, column 2 ×1, column 3 ×1, column 4 ×1
- Row 4: column 1 ×1, column 2 ×1, column 3 ×2, column 4 ×1

The panel should end up like this (spare stones may look different):

```
━ ┓ ━ ┛
┃ ┃ ┏ ┓
┏ ┛ ┃ ┃
┗ ━ ┛ ┗
```

## Level 5: The Sea-Cave Catacombs

**Start:** Answer the phone (**F**) or read the journal.

- Ride a bike, scooter or skateboard — *Any purple vehicle stand*
- Find Thorne's 2 beach notes — *Sunset Beach*
- **Puzzle:** The Sea-Cave Reflectors — *Sea cave, south end of Sunset Beach*

Tap these panel mirrors once each: **1, 2, 3, 4, 5, 6, 8**.

## Level 6: The Singing Stones

**Start:** Answer the phone (**F**) or read the journal.

- Turn a compost heap: Ranger Sam needs compost to mend the woodland paths — *Recycling Center, Garden or School*
- Find Thorne's 2 woodland notes — *Whispering Woods*
- **Puzzle:** The Singing Stones — *A deep clearing in the west of Whispering Woods*

Wait for each song to finish, then tap:

- Song 1: Red → Yellow → Blue
- Song 2: Green → Orange → Purple → Yellow
- Song 3 (already reversed for you): Orange → Purple → Green → Red → Blue

## Level 7: The Great Canyon Pass

**Start:** Go to the **Archaeology Centre** and press E.

- Switch off a wasted light to save power — *Maple Street*
- Journey south to the Great Canyon Pass — *Past Whispering Woods*
- Find the gatekeeper's note — *Near the Canyon Pass*
- **Puzzle:** The Nine Braziers — *East of the Canyon Gate Monolith*

Tap each of these once: row 1, column 1; row 1, column 3; row 2, column 2; row 3, column 1; row 3, column 2.

Panel keys: **1, 3, 5, 7, 8**.

## Level 8: The Tower of the Builders

**Start:** Answer the phone (**F**) or read the journal.

- Find the Builders' Court — *West side of the valley*
- Find the builders' 2 tablets — *In the western ruins*
- **Puzzle:** The Sun Tower — *The Builders' Court*

15 moves. Each is two taps: the plinth to lift from, then the plinth to set down on.

1. I→II
2. I→★
3. II→★
4. I→II
5. ★→I
6. ★→II
7. I→II
8. I→★
9. II→★
10. II→I
11. ★→I
12. II→★
13. I→II
14. I→★
15. II→★

Same thing as number keys (1 = I, 2 = II, 3 = ★): `1 2 1 3 2 3 1 2 3 1 3 2 1 2 1 3 2 3 2 1 3 1 2 3 1 2 1 3 2 3`

## Level 9: The Hanging Gardens

**Start:** Answer the phone (**F**) or read the journal.

- Practise careful watering: 1 crop — *Community Garden*
- Find the gardener's 2 notes — *In the eastern ruins*
- **Puzzle:** The Garden Urns — *The Hanging Gardens*

1. Pour the **8** into the **5** → 3 / 5 / 0
2. Pour the **5** into the **3** → 3 / 2 / 3
3. Pour the **3** into the **8** → 6 / 2 / 0
4. Pour the **5** into the **3** → 6 / 0 / 2
5. Pour the **8** into the **5** → 1 / 5 / 2
6. Pour the **5** into the **3** → 1 / 4 / 3
7. Pour the **3** into the **8** → 4 / 4 / 0

(The three numbers are the water in the 8, 5 and 3 urns.)

## Level 10: The Broken Mural

**Start:** Answer the phone (**F**) or read the journal.

- Find the Mural Hall — *Far east of the valley*
- Find the painter's 2 fragments — *Around the Mural Hall*
- **Puzzle:** The Broken Mural — *The Mural Hall*

Tap the tile showing each number, in this order (20 slides):

`7 5 2 3 4 7 5 4 1 8 7 5 4 1 5 4 1 2 3 6`

## Level 11: The Hall of Gears

**Start:** Answer the phone (**F**) or read the journal.

- Find the engineer's 2 notes — *Around the Hall of Gears*
- **Puzzle:** The Great Beam — *The Hall of Gears*

Final positions: stone 2 = right 2, stone 3 = left 2, stone 4 = left 1, stone 8 = left 3.

Taps from the start, in this order: stone 8 → stone 3 → stone 4 → stone 2 ×2.

## Level 12: The Grove of Six Bells

**Start:** Answer the phone (**F**) or read the journal.

- Find the 3 grove carvings — *The far south-west of the valley*
- **Puzzle:** The Grove of Six Bells — *The Echo Grove*

Tap in this order: Bee bell → Frog bell → Otter bell → Heron bell → Owl bell → Deer bell.

## Level 13: The Star Observatory

**Start:** Answer the phone (**F**) or read the journal.

- Find the 3 star pages — *Around the observatory*
- **Puzzle:** The Star Rings — *The Star Observatory*

Target: Great ring = East, Middle ring = West, Little ring = North.

Taps from the start, in this order: Great ring ×5 → Little ring ×5.

Then press **Pull the lock**.

## Level 14: The Forked Aqueduct

**Start:** Answer the phone (**F**) or read the journal.

- Stop a leak in town — *Around town*
- Find the repair note — *Near the old aqueduct*
- **Puzzle:** The Forked Aqueduct — *South-east of the Sanctuary*

Tap these stones (number = how many times):

- Row 1: column 2 ×3, column 3 ×2, column 4 ×3, column 5 ×1
- Row 2: column 2 ×1, column 3 ×2, column 4 ×1
- Row 3: column 1 ×1, column 2 ×3
- Row 4: column 2 ×1, column 3 ×2, column 4 ×1, column 5 ×2
- Row 5: column 2 ×2, column 3 ×3, column 4 ×2, column 5 ×1

The panel should end up like this (spare stones may look different):

```
┓ ┏ ┓ ┏ ━
━ ┃ ┗ ┛ ┗
━ ┫ ━ ┏ ┗
━ ┃ ┏ ━ ┓
┏ ┗ ┛ ┏ ┛
```

## Level 15: The Crystal Cavern

**Start:** Answer the phone (**F**) or read the journal.

- Find the 2 cavern notes — *Around the crystal cavern*
- **Puzzle:** The Crystal Cavern — *South-east corner of the valley*

Tap these panel mirrors once each: **1, 2, 3, 4, 5, 6, 7, 8, 10**.

## Level 16: Awakening the Sunken Sanctuary

**Start:** Answer the phone (**F**) or read the journal.

- Find Thorne's last 3 pages — *Far corners of the valley*
- Enter the Sanctuary courtyard — *Heart of the Ancient Valley*
- **Puzzle:** The Solarium Core — *Centre of the courtyard*

Target: Brass ring = Sun, Jade ring = Water, Copper ring = Earth's heat.

Taps from the start, in this order: Brass ring ×5 → Jade ring ×3 → Copper ring.

Then press **Pull the lock**.

## After level 16

Go back to the **Archaeology Centre** and press **E** for the ending and the Master Explorer trophy.
