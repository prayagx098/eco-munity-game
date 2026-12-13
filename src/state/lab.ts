/**
 * The Chemistry Research Centre's experiments. Only school-safe materials are on the shelves, and the lab
 * refuses anything that would be unsafe to do for real. Pure data and rules, so `npm run check:lab` can test it.
 */

export type Action = 'stir' | 'heat' | 'filter' | 'wait' | 'blow' | 'paper'
export const ACTIONS: { id: Action; name: string; hint: string }[] = [
  { id: 'stir', name: 'Stir', hint: 'Mix with a glass rod' },
  { id: 'heat', name: 'Heat gently', hint: 'Warm over the burner' },
  { id: 'filter', name: 'Filter', hint: 'Pour through filter paper' },
  { id: 'wait', name: 'Wait a while', hint: 'Some changes are slow' },
  { id: 'blow', name: 'Blow through straw', hint: 'Bubble your breath through' },
  { id: 'paper', name: 'Dip a paper strip', hint: 'Watch what climbs up it' },
]

export interface Substance {
  id: string
  name: string
  group: 'Kitchen liquids' | 'Powders & solids' | 'Lab bottles'
  color: string
  solid?: boolean
  /** how acidic or alkaline it is in water (7 is neutral) */
  pH?: number
  note: string
}

export const SUBSTANCES: Substance[] = [
  { id: 'water', name: 'Water', group: 'Kitchen liquids', color: '#bae6fd', pH: 7, note: 'Pure water is neutral.' },
  { id: 'vinegar', name: 'Vinegar', group: 'Kitchen liquids', color: '#fef3c7', pH: 3, note: 'A weak acid.' },
  { id: 'lemon', name: 'Lemon juice', group: 'Kitchen liquids', color: '#fde047', pH: 2, note: 'Full of citric acid and vitamin C.' },
  { id: 'milk', name: 'Milk', group: 'Kitchen liquids', color: '#f8fafc', pH: 6.5, note: 'Water, fat and protein.' },
  { id: 'oil', name: 'Cooking oil', group: 'Kitchen liquids', color: '#facc15', note: 'Does not mix with water.' },
  { id: 'honey', name: 'Honey', group: 'Kitchen liquids', color: '#d97706', note: 'Thick and heavy.' },
  { id: 'soap', name: 'Dish soap', group: 'Kitchen liquids', color: '#6ee7b7', pH: 9, note: 'Grabs both oil and water.' },
  { id: 'dye', name: 'Food colouring', group: 'Kitchen liquids', color: '#f472b6', note: 'Makes things easy to see.' },
  { id: 'ink', name: 'Black marker ink', group: 'Kitchen liquids', color: '#1f2937', note: 'Is black really one colour?' },
  { id: 'soda', name: 'Baking soda', group: 'Powders & solids', color: '#f1f5f9', solid: true, pH: 8.5, note: 'Sodium bicarbonate: a mild base.' },
  { id: 'salt', name: 'Salt', group: 'Powders & solids', color: '#e2e8f0', solid: true, pH: 7, note: 'Dissolves in water.' },
  { id: 'sugar', name: 'Sugar', group: 'Powders & solids', color: '#ffffff', solid: true, note: 'Made of carbon, hydrogen and oxygen.' },
  { id: 'flour', name: 'Flour', group: 'Powders & solids', color: '#fef9c3', solid: true, note: 'Mostly starch.' },
  { id: 'potato', name: 'Potato slice', group: 'Powders & solids', color: '#eab308', solid: true, note: 'Where a plant stores its food.' },
  { id: 'sand', name: 'Sand', group: 'Powders & solids', color: '#a16207', solid: true, note: 'Does not dissolve.' },
  { id: 'chalk', name: 'Chalk', group: 'Powders & solids', color: '#e7e5e4', solid: true, note: 'Calcium carbonate, like limestone.' },
  { id: 'yeast', name: 'Yeast', group: 'Powders & solids', color: '#ca8a04', solid: true, note: 'A tiny living fungus.' },
  { id: 'nail', name: 'Iron nail', group: 'Powders & solids', color: '#71717a', solid: true, note: 'Plain iron.' },
  { id: 'cabbage', name: 'Red cabbage juice', group: 'Lab bottles', color: '#7c3aed', note: 'A natural indicator: it changes colour.' },
  { id: 'iodine', name: 'Iodine solution', group: 'Lab bottles', color: '#b45309', note: 'A tester. It stains, so handle with care.' },
  { id: 'peroxide', name: 'Peroxide (3%)', group: 'Lab bottles', color: '#e0f2fe', note: 'Weak hydrogen peroxide. Goggles on.' },
  { id: 'limewater', name: 'Limewater', group: 'Lab bottles', color: '#ecfeff', pH: 12, note: 'A clear base. Do not splash it.' },
  { id: 'copper', name: 'Copper sulphate', group: 'Lab bottles', color: '#2563eb', note: 'Blue solution. Harmful if swallowed.' },
]
export const SUB = Object.fromEntries(SUBSTANCES.map((s) => [s.id, s]))

export type Fx = 'bubbles' | 'foam' | 'cloudy' | 'steam' | 'crystals' | 'copper' | 'rust' | 'curds' | 'chroma' | 'layers' | 'filtered'

export interface Experiment {
  id: string
  name: string
  level: 1 | 2 | 3
  /** the research question shown in the notebook */
  ask: string
  /** what each thing in the beaker must be; "a|b" means either will do */
  needs: string[]
  action?: Action
  /** the liquid's colour after it happens */
  color?: string
  fx?: Fx[]
  why: string
}

const ACID = 'vinegar|lemon'
const BASE = 'soda|soap|limewater'
const STARCH = 'flour|potato'

export const EXPERIMENTS: Experiment[] = [
  { id: 'neutral', name: 'The neutral colour', level: 1, ask: 'What colour is cabbage juice in plain water?', needs: ['cabbage', 'water'], color: '#7c3aed', why: 'Water is neutral, so the indicator stays purple.' },
  { id: 'acid', name: 'Finding an acid', level: 1, ask: 'Can cabbage juice tell you something is sour?', needs: ['cabbage', ACID], color: '#ec4899', why: 'Acids turn red cabbage juice pink or red. Sour foods are usually acids.' },
  { id: 'base', name: 'Finding a base', level: 1, ask: 'What happens to cabbage juice in something soapy?', needs: ['cabbage', BASE], color: '#14b8a6', why: 'Bases turn red cabbage juice blue-green.' },
  { id: 'neutralise', name: 'Neutralisation', level: 2, ask: 'Can a base cancel out an acid?', needs: ['cabbage', ACID, BASE], color: '#8b5cf6', fx: ['bubbles'], why: 'An acid and a base react to make a salt and water, and the colour goes back towards purple.' },
  { id: 'fizz', name: 'Make a gas', level: 1, ask: 'Can two kitchen things make bubbles?', needs: [ACID, 'soda'], color: '#fef9c3', fx: ['bubbles'], why: 'The acid reacts with baking soda and gives off carbon dioxide gas. That is what makes cakes rise.' },
  { id: 'chalk', name: 'Acid rain on stone', level: 2, ask: 'What could acid rain do to a limestone statue?', needs: ['chalk', ACID], color: '#f5f5f4', fx: ['bubbles'], why: 'Acid slowly eats chalk and limestone, releasing carbon dioxide. Clean air protects old buildings.' },
  { id: 'curds', name: 'Curdling milk', level: 1, ask: 'What does sour juice do to milk?', needs: ['milk', ACID], color: '#fefce8', fx: ['curds'], why: 'Acid makes the milk protein clump together into curds. This is how paneer starts.' },
  { id: 'paneer', name: 'Separate the curds', level: 2, ask: 'Can you get the solid part out of curdled milk?', needs: ['milk', ACID], action: 'filter', color: '#fef9c3', fx: ['filtered', 'curds'], why: 'The filter holds back the solid curds and lets the watery whey through.' },
  { id: 'starch', name: 'The starch test', level: 1, ask: 'How can you tell if a food has starch?', needs: ['iodine', STARCH], color: '#1e1b4b', why: 'Iodine turns blue-black when it meets starch.' },
  { id: 'vitc', name: 'Vitamin C detective', level: 3, ask: 'Can lemon juice undo the blue-black colour?', needs: ['iodine', STARCH, 'lemon'], color: '#fef08a', why: 'Vitamin C changes iodine into a colourless form, so the dark colour fades. Scientists use this to measure vitamin C.' },
  { id: 'elephant', name: 'Elephant toothpaste', level: 3, ask: 'Can a tiny fungus make a mountain of foam?', needs: ['peroxide', 'soap', 'yeast'], color: '#fbcfe8', fx: ['foam', 'bubbles'], why: 'Yeast has an enzyme that splits peroxide into water and oxygen very fast. The soap traps the oxygen as foam.' },
  { id: 'breath', name: 'Testing your breath', level: 2, ask: 'What gas do you breathe out?', needs: ['limewater'], action: 'blow', color: '#e7e5e4', fx: ['cloudy', 'bubbles'], why: 'Carbon dioxide turns limewater milky. It is the test for that gas.' },
  { id: 'copper', name: 'Copper from a blue liquid', level: 3, ask: 'What happens to an iron nail left in copper sulphate?', needs: ['copper', 'nail'], action: 'wait', color: '#5eead4', fx: ['copper'], why: 'Iron is more reactive than copper, so it takes copper’s place. Brown copper coats the nail and the blue fades.' },
  { id: 'rust', name: 'How things rust', level: 2, ask: 'What makes an iron nail go rusty?', needs: ['nail', 'water', 'salt'], action: 'wait', color: '#fdba74', fx: ['rust'], why: 'Iron, water and oxygen make rust, and salt speeds it up. That is why bikes near the sea are painted and oiled.' },
  { id: 'crystals', name: 'Grow salt crystals', level: 2, ask: 'Can you get salt back out of salt water?', needs: ['salt', 'water'], action: 'heat', color: '#e0f2fe', fx: ['steam', 'crystals'], why: 'The water evaporates and leaves the salt behind as crystals. Sea salt is made this way with sunshine.' },
  { id: 'caramel', name: 'Heating sugar', level: 2, ask: 'Is melting sugar only melting?', needs: ['sugar'], action: 'heat', color: '#92400e', fx: ['bubbles'], why: 'Heat breaks sugar into new brown substances. It is a chemical change: you cannot get the sugar back by cooling.' },
  { id: 'boil', name: 'Water to vapour', level: 1, ask: 'Where does water go when it boils?', needs: ['water'], action: 'heat', color: '#bae6fd', fx: ['steam', 'bubbles'], why: 'Heat turns liquid water into water vapour. Cool it and it becomes water again: a physical change.' },
  { id: 'density', name: 'A rainbow tower', level: 2, ask: 'Can three liquids stack on top of each other?', needs: ['honey', 'water', 'oil'], fx: ['layers'], why: 'Honey is denser than water, and water is denser than oil, so they settle in that order.' },
  { id: 'separate', name: 'Oil and water', level: 1, ask: 'If you stir hard enough, will oil mix with water?', needs: ['oil', 'water'], action: 'stir', fx: ['layers'], why: 'Oil and water do not mix. This is why an oil spill floats on the sea.' },
  { id: 'emulsion', name: 'Soap to the rescue', level: 3, ask: 'What can help oil and water mix?', needs: ['oil', 'water', 'soap'], action: 'stir', color: '#d9f99d', fx: ['cloudy'], why: 'Soap has one end that likes water and one that likes oil, so it breaks oil into tiny drops. That is how washing works.' },
  { id: 'sand', name: 'Clean the muddy water', level: 1, ask: 'How can you get sand out of water?', needs: ['sand', 'water'], action: 'filter', color: '#bae6fd', fx: ['filtered'], why: 'Sand does not dissolve, so filter paper catches it. Water works use sand beds in the same way.' },
  { id: 'chroma', name: 'Hidden colours', level: 2, ask: 'Is black ink really black?', needs: ['ink', 'water'], action: 'paper', fx: ['chroma'], why: 'Black ink is a mix of dyes. Water carries each one up the paper at a different speed. This is chromatography.' },
]

export const EXPERIMENT_COINS = { 1: 10, 2: 15, 3: 25 } as const

const fits = (need: string, item: string) => need.split('|').includes(item)

/** which experiment this beaker performs, if any; the most detailed one wins */
export function findExperiment(items: string[], action?: Action): Experiment | undefined {
  return EXPERIMENTS.filter(
    (e) =>
      e.action === action &&
      e.needs.every((n) => items.some((i) => fits(n, i))) &&
      // water and colouring never get in the way; anything else extra spoils the experiment
      items.every((i) => i === 'water' || i === 'dye' || e.needs.some((n) => fits(n, i))),
  ).sort((a, b) => b.needs.length - a.needs.length)[0]
}

/** a reason to refuse, when doing this for real would be unsafe */
export function unsafe(items: string[], action: Action): string | null {
  if (action !== 'heat') return null
  if (items.includes('oil')) return 'We never heat cooking oil in this lab. Hot oil can catch fire and water cannot put it out.'
  if (items.includes('peroxide')) return 'Peroxide must not be heated. It breaks apart quickly and can spit hot liquid.'
  if (items.includes('iodine')) return 'Heating iodine makes a vapour you should not breathe.'
  if (items.includes('copper')) return 'Do not heat copper sulphate here: it can spit. Let it react on its own.'
  return null
}

/** what pH paper would read, or null when there is no watery mixture to test */
export function phOf(items: string[]): number | null {
  if (items.includes('copper')) return 4
  const values = items.map((i) => SUB[i]?.pH).filter((v): v is number => v !== undefined)
  if (!values.length) return null
  const low = Math.min(...values)
  const high = Math.max(...values)
  if (low < 6 && high > 8) return 7
  return low < 6 ? low : high > 7.5 ? high : 7
}

const mix = (colors: string[]) => {
  const rgb = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
  return '#' + [0, 1, 2].map((k) => Math.round(rgb.reduce((a, c) => a + c[k], 0) / rgb.length).toString(16).padStart(2, '0')).join('')
}

/** the colour of a beaker nothing special has happened to: strong colours win over clear liquids */
export function colorOf(items: string[]) {
  const strong = ['ink', 'copper', 'cabbage', 'iodine', 'dye', 'honey'].filter((i) => items.includes(i))
  const from = strong.length ? strong : items.filter((i) => !SUB[i].solid)
  return from.length ? mix(from.map((i) => SUB[i].color)) : '#e0f2fe'
}

/** used up or harmful things that must not go down the sink */
export const needsWasteJar = (items: string[]) => items.some((i) => i === 'copper' || i === 'iodine' || i === 'limewater')
