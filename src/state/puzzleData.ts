/** The sixteen puzzles. A teacher can change riddles, hints and answers here; `npm run check:story` proves they still work. */
import type { PuzzleDef } from './puzzles'
import type { PuzzleKey } from './storySites'

/**
 * Builds a water-channel grid from the finished picture. Each number says which sides a tile joins in the solved
 * channel (north 1, east 2, south 4, west 8); 0 marks a spare tile that only gets in the way.
 */
function channels(masks: number[], seed: number) {
  let s = seed
  const rnd = (n: number) => (s = (s * 48271) % 2147483647) % n
  const shapes: [string, number][] = [['I', 5], ['L', 3], ['T', 7]]
  const turn = (m: number) => ((m << 1) | (m >> 3)) & 15
  const tiles: string[] = []
  const solution: number[] = []
  const scramble: number[] = []
  for (const mask of masks) {
    let found: [string, number] | null = null
    for (const [name, base] of shapes) {
      let m = base
      for (let t = 0; t < 4 && !found; t++, m = turn(m)) if (m === mask) found = [name, t]
    }
    const [name, at] = found ?? [rnd(2) ? 'L' : 'I', rnd(4)]
    tiles.push(name)
    solution.push(at)
    // every channel tile starts turned away from its answer (a straight one looks the same every half turn)
    scramble.push((at + (name === 'I' ? 1 : 1 + rnd(3))) % 4)
  }
  return { tiles, solution, scramble }
}

const COMPASS = ['North', 'East', 'South', 'West']
const COMPASS8 = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west']
const SYMBOLS = ['☀️ Sun', '🌬️ Wind', '💧 Water', '🌱 Seed', "🌋 Earth's heat", '🌙 Moon']

export const PUZZLES: Record<PuzzleKey, PuzzleDef> = {
  desk: {
    type: 'wheels',
    title: 'The Cipher Drums',
    clue: '"The word that opens this lock is not the word I wrote down. An explorer never leaves a key lying in plain sight."',
    hints: ['All three torn pages matter. One of them is a rule, and one is a message.', 'Apply the rule backwards: move each letter of the coded word one place back in the alphabet.', 'S becomes R, J becomes I. Carry on with the other three letters.'],
    how: 'Turn each drum until the five letters in the front window spell the word. Then pull the latch.',
    wheels: [
      ['T', 'M', 'R', 'S', 'B', 'L'],
      ['O', 'A', 'J', 'I', 'U', 'E'],
      ['W', 'N', 'C', 'V', 'D', 'G'],
      ['F', 'A', 'O', 'K', 'E', 'H'],
      ['S', 'N', 'T', 'D', 'R', 'Y'],
    ],
    answer: 'RIVER',
    solvedTitle: "Thorne's Field Journal",
    solvedText: 'The drums fall into line, and the secret desk gives up its journal.',
  },
  meridian: {
    type: 'rotors',
    title: 'The Sun-Dagger Meridian',
    clue: '"Four keep watch over the sun. Their gears are joined under your feet, so when one turns, it does not always turn alone."',
    hints: ['First work out where each guardian must end up from your journal pages. Then watch which others move when you turn one.', 'Eagle East, Turtle North, Fox South, Owl West. One guardian turns nobody else: save it for last.', 'The Owl moves alone. Set the Eagle first, then the Turtle, then the Fox... and check the Turtle again.'],
    how: 'Tap a guardian to give it a quarter turn. Watch the others! When all four look the right way, lock the meridian.',
    pieces: [{ label: 'Eagle', icon: '🦅' }, { label: 'Turtle', icon: '🐢' }, { label: 'Fox', icon: '🦊' }, { label: 'Owl', icon: '🦉' }],
    faces: COMPASS,
    start: [2, 3, 1, 1],
    answer: [1, 0, 2, 3],
    links: [[0, 2], [1, 3], [2, 1], [3]],
    step: [[1, 1], [1, 1], [1, 1], [1]],
    solvedTitle: 'The Meridian Sun-Disc',
    solvedText: 'A blade of light falls across the great dial, and the Sun-Disc rises.',
  },
  sentinel: {
    type: 'sequence',
    title: 'The Seven Root Stones',
    clue: '"Tell me the whole story of a forest. Begin with what a squirrel forgets. Do not stop where a careless child would stop."',
    hints: ['A fallen tree is not the end of the story. What happens to dead wood?', 'The story runs: something is planted, it grows, it falls, it is eaten, and it becomes ground.', 'Seed, sprout, young tree, great tree... then the log, who eats the log, and what they leave.'],
    how: 'Tap the stones in order. The Sentinel only judges once all seven are lit.',
    pieces: [{ label: 'Fungi', icon: '🍄' }, { label: 'Great tree', icon: '🌳' }, { label: 'Seed', icon: '🌰' }, { label: 'Rich soil', icon: '🟤' }, { label: 'Young tree', icon: '🌿' }, { label: 'Fallen log', icon: '🪵' }, { label: 'Sprout', icon: '🌱' }],
    answer: [2, 6, 4, 1, 5, 0, 3],
    solvedTitle: 'The Jade Astrolabe',
    solvedText: 'The roots unwind from the chest, one after another.',
  },
  sluice: {
    type: 'pipes',
    title: 'The Water Table',
    clue: '"The Ancients drew their whole aqueduct on this table. Give the water one unbroken road from the spring-mouth to the far gate, and let not one drop fall on the ground."',
    hints: ['Start at the inlet on the left and follow the water tile by tile.', 'The road is long and winding. Open ends that lead nowhere will spill.', 'The water goes right, drops two rows, doubles back to the left edge, then crosses the bottom before climbing again.'],
    how: 'Tap a stone tile to turn it. Water flows live: orange sparks mark a spill.',
    size: 4,
    ...channels([10, 12, 0, 0, 0, 5, 6, 12, 6, 9, 5, 5, 3, 10, 9, 3], 7),
    source: [0, 'W'],
    outlets: [[3, 'E']],
    solvedTitle: 'The Sunken Aqueduct Key',
    solvedText: 'Water races along the table, and the old sluice thunders open.',
  },
  mirror: {
    type: 'mirrors',
    title: 'The Sea-Cave Reflectors',
    clue: '"One ray of sun, two sleeping stones. Both must wake from the same light. Rocks give nothing back."',
    hints: ['Light passes straight through a crystal, so one beam can wake both.', 'Wake the nearer stone first by sending the light down, right, up and then back to the left.', 'After the first crystal the beam must turn down again and then head right along the second row from the bottom.'],
    how: 'Tap a mirror to swing it. Some mirrors are decoys.',
    size: 6,
    entryRow: 0,
    mirrors: [
      { r: 0, c: 2, start: 0 }, { r: 3, c: 2, start: 0 }, { r: 3, c: 4, start: 1 }, { r: 1, c: 4, start: 0 },
      { r: 1, c: 1, start: 1 }, { r: 4, c: 1, start: 0 }, { r: 2, c: 3, start: 0 }, { r: 0, c: 4, start: 1 }, { r: 5, c: 5, start: 0 },
    ],
    rocks: [[0, 5], [2, 0], [5, 2], [3, 5], [4, 5]],
    targets: [[1, 3], [4, 3]],
    solution: [1, 1, 0, 1, 0, 1, 0, 0, 0],
    solvedTitle: 'The Canyon Glyph Tablet',
    solvedText: 'Both stones blaze, and the cave wall gives up its tablet.',
  },
  singing: {
    type: 'memory',
    title: 'The Singing Stones',
    clue: '"The forest sings three songs. Sing each one back to me. The last must walk home the way it came."',
    hints: ['Watch the whole song before you touch a stone. You can ask to hear it again.', 'Say the colours out loud as they light up. It is easier to remember words.', 'For the third song, start with the last stone you heard and finish with the first.'],
    how: 'Listen, then tap the stones in the same order. Three songs, each longer than the last.',
    pieces: [{ label: 'Red stone', icon: '🔴' }, { label: 'Orange stone', icon: '🟠' }, { label: 'Yellow stone', icon: '🟡' }, { label: 'Green stone', icon: '🟢' }, { label: 'Blue stone', icon: '🔵' }, { label: 'Purple stone', icon: '🟣' }],
    rounds: [{ song: [0, 2, 4] }, { song: [3, 1, 5, 2] }, { song: [4, 0, 3, 5, 1], backwards: true }],
    solvedTitle: "The Singer's Lens",
    solvedText: 'Six notes ring together, and a crystal lens rises from the moss.',
  },
  gate: {
    type: 'lights',
    title: 'The Nine Braziers',
    clue: '"The bridge answers only when every fire burns together. But my fires are sociable: touch one, and its neighbours change their minds."',
    hints: ['Each brazier flips itself and the ones directly beside, above and below it.', 'Pressing the same brazier twice undoes it, so you never need any brazier more than once.', 'You need five touches. Think about the corners and the bottom edge.'],
    how: 'Tap a brazier. It and its neighbours switch between lit and dark. Light all nine.',
    size: 3,
    presses: [0, 2, 4, 6, 7],
    solvedTitle: 'The Great Arch Bridge',
    solvedText: 'Nine flames roar, and the ancient bridge lowers across the gorge.',
  },
  towers: {
    type: 'hanoi',
    title: 'The Sun Tower',
    clue: '"Carry my tower to the far plinth, as the builders did: one stone at a time, and never the great upon the small."',
    hints: ['To move the biggest stone, all three above it must be waiting together on the middle plinth.', 'Break it down: move three stones to the middle, then the big one across, then the three again.', 'Send the smallest stone to the middle plinth first. It takes fifteen moves at best.'],
    how: 'Tap a plinth to lift its top stone, then tap where to set it down.',
    discs: 4,
    solvedTitle: 'The Builder’s Seal',
    solvedText: 'The tower stands again, and a golden seal drops from its base.',
  },
  jars: {
    type: 'jars',
    title: 'The Garden Urns',
    clue: '"Two gardens, one great urn of eight measures, and no marks on any jar. Give each garden exactly four. A keeper wastes nothing."',
    hints: ['The only exact amounts you can make come from pouring until one urn is full or the other is empty.', 'Begin by filling the 5-urn from the 8-urn, then fill the 3-urn from the 5.', 'After that, send the 3 back to the 8, move what is left in the 5 into the 3, and fill the 5 again.'],
    how: 'Tap an urn to pick it up, then tap another to pour. Pouring stops when one is empty or the other is full.',
    sizes: [8, 5, 3],
    start: [8, 0, 0],
    goal: [4, 4, 0],
    pieces: [{ label: 'Great urn (8)', icon: '🏺' }, { label: 'Tall urn (5)', icon: '🏺' }, { label: 'Small urn (3)', icon: '🏺' }],
    solvedTitle: 'The Seed Jar',
    solvedText: 'Both gardens drink the same, and the roots push up a sealed seed jar.',
  },
  mural: {
    type: 'slide',
    title: 'The Broken Mural',
    clue: '"Before the great shaking, this wall showed how the valley lived. Put the world back the way it was, with sky above and water below."',
    hints: ['Finish the top row first, then leave it alone.', 'After the top row, finish the left column. That leaves a small 2 by 2 corner to cycle.', 'The empty space belongs in the bottom-right corner when you are done.'],
    how: 'Tap a tile next to the gap to slide it. The small picture in the corner of each tile shows its number.',
    size: 3,
    scramble: [8, 6, 4, 3, 2, 1, 7, 0, 5],
    solvedTitle: 'The Map of the Valley',
    solvedText: 'The picture is whole, and lines appear on it that were never there before.',
  },
  gears: {
    type: 'levers',
    title: 'The Great Beam',
    clue: '"The weight of a thing is not the whole of its strength. Ask a child on a see-saw. Hang all four stones, and hold the beam level against my iron heart."',
    hints: ['A stone pushes harder the further it hangs from the middle: weight × number of steps.', 'The iron heart pushes right with 10 × 3 = 30. Your stones must beat the right side back by 30.', 'Hang the heaviest stone as far left as it goes. Only the lightest stone belongs on the right.'],
    how: 'Tap a stone to move it along the empty hooks. Hooks are 1, 2 or 3 steps from the middle.',
    weights: [2, 3, 4, 8],
    slots: [-3, -2, -1, 1, 2, 3],
    fixed: { weight: 10, slot: 3 },
    solvedTitle: 'The Core Keystone',
    solvedText: 'The beam settles level, the gears roll, and the Keystone rises.',
  },
  echo: {
    type: 'sequence',
    title: 'The Grove of Six Bells',
    clue: '"Whoever makes honey woke first. The one who sings after rain answered at once. The hunter of the night spoke just before the antlered one, who always comes last. The long-legged fisher waited for the one who cracks shells on its belly."',
    hints: ['Match each riddle to an animal first.', 'Bee is first and Deer is last. The Frog follows the Bee, and the Owl comes just before the Deer.', 'That leaves two places in the middle. The fisher is the Heron, and it comes after the Otter.'],
    how: 'Ring all six bells in order.',
    pieces: [{ label: 'Heron bell', icon: '🪶' }, { label: 'Bee bell', icon: '🐝' }, { label: 'Deer bell', icon: '🦌' }, { label: 'Otter bell', icon: '🦦' }, { label: 'Owl bell', icon: '🦉' }, { label: 'Frog bell', icon: '🐸' }],
    answer: [1, 5, 3, 0, 4, 2],
    solvedTitle: 'The Echo Shell',
    solvedText: 'The grove rings like one great bell, and something falls from the oldest branch.',
  },
  stars: {
    type: 'rotors',
    title: 'The Star Rings',
    clue: '"Set my sky for the morning I left. The great ring greets the sunrise. The middle ring turns its back on the great one. The little ring stands a quarter turn onward from the middle, the way a clock goes."',
    hints: ['Sunrise is East. "Turns its back" means the exact opposite direction.', 'Great ring East, middle ring West, little ring North.', 'Turning a ring can drag the next one. Get the great ring right first, then the middle, then the little one.'],
    how: 'Tap a ring to turn it one notch (an eighth of a circle). Inner rings can be dragged along. Then lock the sky.',
    pieces: [{ label: 'Great ring', icon: '🟡' }, { label: 'Middle ring', icon: '🔵' }, { label: 'Little ring', icon: '🟢' }],
    faces: COMPASS8,
    start: [5, 1, 3],
    answer: [2, 6, 0],
    links: [[0, 1], [1, 2], [2]],
    step: [[1, 1], [1, -1], [1]],
    solvedTitle: 'The Star Chart',
    solvedText: 'The sky locks into place, and a beam points straight to the old aqueduct.',
  },
  aqueduct: {
    type: 'pipes',
    title: 'The Forked Aqueduct',
    clue: '"One spring must serve two villages. Neither may go thirsty, and not one drop may be lost. Greed took only one road. A keeper builds two."',
    hints: ['Somewhere the water has to split. Look for the three-way stones.', 'The split is close to the inlet: one branch climbs and one drops.', 'The upper branch zig-zags to the top-right gate. The lower one makes a long loop to the bottom gate.'],
    how: 'Tap a tile to turn it. Both gates must run, with no spills.',
    size: 5,
    ...channels([0, 6, 12, 6, 10, 0, 5, 3, 9, 0, 10, 13, 0, 0, 0, 0, 5, 6, 10, 12, 0, 3, 9, 6, 9], 23),
    source: [2, 'W'],
    outlets: [[0, 'E'], [3, 'S']],
    solvedTitle: 'The Twin Springs Charm',
    solvedText: 'Water leaps down both roads at once, and the valley drinks.',
  },
  crystal: {
    type: 'mirrors',
    title: 'The Crystal Cavern',
    clue: '"Three crystals sleep apart, and the sun is generous only once. Lead one ray past all three."',
    hints: ['The first move of the beam is upwards, to the top row.', 'Go along the top, come down the right side, then step back to the middle before going down again.', 'The last crystal is on the bottom row, and the light reaches it travelling from right to left.'],
    how: 'Tap a mirror to swing it. One beam, three crystals.',
    size: 7,
    entryRow: 1,
    mirrors: [
      { r: 1, c: 1, start: 1 }, { r: 0, c: 1, start: 1 }, { r: 0, c: 5, start: 0 }, { r: 2, c: 5, start: 1 }, { r: 2, c: 3, start: 1 },
      { r: 4, c: 3, start: 0 }, { r: 4, c: 6, start: 0 }, { r: 6, c: 6, start: 1 }, { r: 3, c: 1, start: 0 }, { r: 2, c: 1, start: 1 }, { r: 5, c: 3, start: 0 },
    ],
    rocks: [[3, 5], [5, 1], [1, 3], [6, 0], [3, 6], [5, 4]],
    targets: [[0, 3], [4, 5], [6, 2]],
    solution: [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0],
    solvedTitle: 'The Prism Heart',
    solvedText: 'Three crystals sing with light, and the way to the Solarium glows.',
  },
  solarium: {
    type: 'rotors',
    title: 'The Solarium Core',
    clue: '"Bring each ring its own power to the keeper’s mark. Brass remembers what shines above. Jade remembers what runs between. Copper remembers what burns below, and never sleeps."',
    hints: ['Each ring needs one symbol in the front. Think of the three powers the Ancients lived by.', 'Brass shows the Sun, Jade shows Water, Copper shows the heat from inside the Earth.', 'Every ring drags another. Solve Brass, then Jade, then fix whatever Copper has disturbed, and go round again if you need to.'],
    how: 'Tap a ring to turn it. The rings are linked in a circle. When all three symbols are right, place the Keystone.',
    pieces: [{ label: 'Brass ring', icon: '🟠' }, { label: 'Jade ring', icon: '🟢' }, { label: 'Copper ring', icon: '🟤' }],
    faces: SYMBOLS,
    start: [5, 1, 3],
    answer: [0, 2, 4],
    links: [[0, 1], [1, 2], [2, 0]],
    step: [[1, 2], [1, 2], [1, 2]],
    solvedTitle: 'The Sunken Sanctuary Awakens',
    solvedText: 'Geysers leap, the great rings spin, and clean light floods the whole valley.',
  },
}
