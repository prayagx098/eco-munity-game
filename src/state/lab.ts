/**
 * The Chemistry Research Centre's experiments. Only school-safe materials are on the shelves, and the lab
 * refuses anything that would be unsafe to do for real. Pure data and rules, so `npm run check:lab` can test it.
 */

export type Action = 'stir' | 'heat' | 'burn' | 'electric' | 'splint' | 'filter' | 'wait' | 'blow' | 'paper' | 'magnet'
export const ACTIONS: { id: Action; name: string; hint: string }[] = [
  { id: 'stir', name: 'Stir', hint: 'Mix with a glass rod' },
  { id: 'heat', name: 'Heat gently', hint: 'Warm over the burner' },
  { id: 'burn', name: 'Hold in the flame', hint: 'Some things burn with a colour' },
  { id: 'electric', name: 'Pass electricity', hint: 'Two electrodes and a battery' },
  { id: 'splint', name: 'Test gas with a splint', hint: 'Which gas is coming off?' },
  { id: 'filter', name: 'Filter', hint: 'Pour through filter paper' },
  { id: 'wait', name: 'Wait a while', hint: 'Some changes are slow' },
  { id: 'blow', name: 'Blow through straw', hint: 'Bubble your breath through' },
  { id: 'paper', name: 'Dip a paper strip', hint: 'Watch what climbs up it' },
  { id: 'magnet', name: 'Use a magnet', hint: 'See what it pulls out' },
]

export const GROUPS = ['Kitchen liquids', 'Powders & solids', 'Metals', 'Acids & bases', 'Salts & solutions'] as const

export interface Substance {
  id: string
  name: string
  group: (typeof GROUPS)[number]
  color: string
  solid?: boolean
  /** how acidic or alkaline it is in water (7 is neutral) */
  pH?: number
  note: string
}

export const SUBSTANCES: Substance[] = [
  { id: 'tea', name: 'Black tea', group: 'Kitchen liquids', color: '#7c2d12', pH: 5.5, note: 'Cold tea, full of colour.' },
  { id: 'fizzy', name: 'Soda water', group: 'Kitchen liquids', color: '#cffafe', pH: 4.5, note: 'Water with carbon dioxide squeezed in.' },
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
  { id: 'nail', name: 'Iron nail', group: 'Metals', color: '#71717a', solid: true, note: 'Plain iron.' },
  { id: 'turmeric', name: 'Turmeric', group: 'Powders & solids', color: '#f59e0b', solid: true, note: 'A yellow spice that is also an indicator.' },
  { id: 'cornflour', name: 'Cornflour', group: 'Powders & solids', color: '#fffbeb', solid: true, note: 'Very fine starch grains.' },
  { id: 'epsom', name: 'Epsom salt', group: 'Powders & solids', color: '#f8fafc', solid: true, pH: 7, note: 'Magnesium sulphate.' },
  { id: 'ice', name: 'Ice cubes', group: 'Powders & solids', color: '#e0f2fe', solid: true, note: 'Solid water.' },
  { id: 'eggshell', name: 'Egg shell', group: 'Powders & solids', color: '#fde6c8', solid: true, note: 'Mostly calcium carbonate.' },
  { id: 'raisins', name: 'Raisins', group: 'Powders & solids', color: '#6b2142', solid: true, note: 'Wrinkly dried grapes.' },
  { id: 'pepper', name: 'Ground pepper', group: 'Powders & solids', color: '#44403c', solid: true, note: 'Floats on water.' },
  { id: 'apple', name: 'Apple slice', group: 'Powders & solids', color: '#fef3c7', solid: true, note: 'Freshly cut.' },
  { id: 'filings', name: 'Iron filings', group: 'Metals', color: '#52525b', solid: true, note: 'Tiny bits of iron.' },
  { id: 'cabbage', name: 'Red cabbage juice', group: 'Acids & bases', color: '#7c3aed', note: 'A natural indicator: it changes colour.' },
  { id: 'iodine', name: 'Iodine solution', group: 'Salts & solutions', color: '#b45309', note: 'A tester. It stains, so handle with care.' },
  { id: 'peroxide', name: 'Peroxide (3%)', group: 'Salts & solutions', color: '#e0f2fe', note: 'Weak hydrogen peroxide. Goggles on.' },
  { id: 'limewater', name: 'Limewater', group: 'Acids & bases', color: '#ecfeff', pH: 12, note: 'A clear base. Do not splash it.' },
  { id: 'copper', name: 'Copper sulphate', group: 'Salts & solutions', color: '#2563eb', note: 'Blue solution. Harmful if swallowed.' },
  { id: 'dryice', name: 'Dry ice', group: 'Powders & solids', color: '#f1f5f9', solid: true, note: 'Frozen carbon dioxide at −78 °C. Tongs only.' },
  { id: 'charcoal', name: 'Charcoal', group: 'Powders & solids', color: '#27272a', solid: true, note: 'Almost pure carbon.' },
  { id: 'sulphur', name: 'Sulphur', group: 'Powders & solids', color: '#facc15', solid: true, note: 'A yellow element.' },
  { id: 'borax', name: 'Borax', group: 'Powders & solids', color: '#f8fafc', solid: true, note: 'A cleaning powder. Do not taste.' },
  { id: 'pvaglue', name: 'White glue', group: 'Kitchen liquids', color: '#fafafa', note: 'PVA glue: long stringy molecules.' },
  { id: 'sodium', name: 'Sodium', group: 'Metals', color: '#d4d4d8', solid: true, note: 'A soft metal kept under oil. Teacher only.' },
  { id: 'potassium', name: 'Potassium', group: 'Metals', color: '#c4b5fd', solid: true, note: 'Even livelier than sodium. Teacher only.' },
  { id: 'lithium', name: 'Lithium', group: 'Metals', color: '#a1a1aa', solid: true, note: 'The gentlest of the water-loving metals. Teacher only.' },
  { id: 'calcium', name: 'Calcium', group: 'Metals', color: '#d6d3d1', solid: true, note: 'The metal in your bones and teeth.' },
  { id: 'magnesium', name: 'Magnesium ribbon', group: 'Metals', color: '#e5e7eb', solid: true, note: 'A light, silvery metal.' },
  { id: 'zinc', name: 'Zinc granules', group: 'Metals', color: '#94a3b8', solid: true, note: 'Used to stop steel rusting.' },
  { id: 'cumetal', name: 'Copper turnings', group: 'Metals', color: '#c2410c', solid: true, note: 'Curls of pure copper.' },
  { id: 'hcl', name: 'Hydrochloric acid', group: 'Acids & bases', color: '#f0f9ff', pH: 1, note: 'Dilute. Your stomach makes this acid too.' },
  { id: 'h2so4', name: 'Sulphuric acid', group: 'Acids & bases', color: '#f8fafc', pH: 1, note: 'Dilute. Used in car batteries.' },
  { id: 'naoh', name: 'Sodium hydroxide', group: 'Acids & bases', color: '#eff6ff', pH: 13, note: 'A strong base. Stings skin.' },
  { id: 'ammonia', name: 'Ammonia solution', group: 'Acids & bases', color: '#f0fdfa', pH: 11, note: 'A sharp-smelling base.' },
  { id: 'washsoda', name: 'Washing soda', group: 'Acids & bases', color: '#e2e8f0', solid: true, pH: 11, note: 'Sodium carbonate: a cleaning base.' },
  { id: 'phenol', name: 'Phenolphthalein', group: 'Salts & solutions', color: '#f8fafc', note: 'An indicator: clear in acid, pink in base.' },
  { id: 'universal', name: 'Universal indicator', group: 'Salts & solutions', color: '#22c55e', note: 'Shows a whole rainbow of pH.' },
  { id: 'silver', name: 'Silver nitrate', group: 'Salts & solutions', color: '#f1f5f9', note: 'Tests for chloride. Stains skin black.' },
  { id: 'lead', name: 'Lead nitrate', group: 'Salts & solutions', color: '#f5f5f4', note: 'Poisonous. Teacher only, never down the sink.' },
  { id: 'ki', name: 'Potassium iodide', group: 'Salts & solutions', color: '#fefce8', note: 'A clear salt solution.' },
  { id: 'barium', name: 'Barium chloride', group: 'Salts & solutions', color: '#f8fafc', note: 'Tests for sulphate. Poisonous.' },
  { id: 'ferric', name: 'Iron chloride', group: 'Salts & solutions', color: '#ca8a04', note: 'An orange iron salt.' },
  { id: 'ferrous', name: 'Iron sulphate', group: 'Salts & solutions', color: '#a7f3d0', note: 'A pale green iron salt.' },
  { id: 'permanganate', name: 'Potassium permanganate', group: 'Salts & solutions', color: '#7e22ce', note: 'Deep purple crystals in water.' },
  { id: 'mno2', name: 'Manganese dioxide', group: 'Salts & solutions', color: '#18181b', solid: true, note: 'A black powder that speeds reactions up.' },
  { id: 'cacl2', name: 'Calcium chloride', group: 'Salts & solutions', color: '#f8fafc', solid: true, note: 'Dries the air; used on icy roads.' },
  { id: 'kcl', name: 'Potassium chloride', group: 'Salts & solutions', color: '#fafafa', solid: true, note: 'A salt for flame tests.' },
  { id: 'licl', name: 'Lithium chloride', group: 'Salts & solutions', color: '#fdf4ff', solid: true, note: 'A salt for flame tests.' },
  { id: 'srcl', name: 'Strontium chloride', group: 'Salts & solutions', color: '#fff1f2', solid: true, note: 'Puts the red in fireworks.' },
  { id: 'cucl', name: 'Copper chloride', group: 'Salts & solutions', color: '#14b8a6', solid: true, note: 'Blue-green crystals.' },
  { id: 'cucarb', name: 'Copper carbonate', group: 'Salts & solutions', color: '#10b981', solid: true, note: 'A green powder.' },
  { id: 'nh4cl', name: 'Ammonium chloride', group: 'Salts & solutions', color: '#ffffff', solid: true, note: 'White crystals used in dry cells.' },
]
export const SUB = Object.fromEntries(SUBSTANCES.map((s) => [s.id, s]))

export type Fx = 'bubbles' | 'foam' | 'cloudy' | 'steam' | 'crystals' | 'copper' | 'rust' | 'curds' | 'chroma' | 'layers' | 'filtered' | 'skate' | 'flame' | 'precip' | 'fog' | 'tree' | 'slime' | 'char' | 'melt' | 'browned' | 'soften' | 'spread' | 'swirl'

export interface Experiment {
  id: string
  name: string
  level: 1 | 2 | 3
  /** the research question shown in the notebook */
  ask: string
  /** what each thing in the beaker must be; "a|b" means either will do */
  needs: string[]
  action?: Action
  /** what the thermometer reads, in °C (room temperature when not given) */
  temp?: number
  /** a question to check what was learned: the first answer is the right one */
  quiz: [string, string, string, string]
  /** the liquid's colour after it happens */
  color?: string
  fx?: Fx[]
  /** the colour of a flame, or of a solid that appears */
  flame?: string
  deposit?: string
  /** too risky for students to do themselves: the lab shows it as a teacher demonstration */
  demo?: boolean
  /** what there is to see, when the effects alone do not say it rightly */
  see?: string[]
  why: string
}

const ACID = 'vinegar|lemon|hcl'
const BASE = 'soda|soap|limewater|naoh'
const STRONG_ACID = 'hcl|h2so4'
const STARCH = 'flour|potato'

export const EXPERIMENTS: Experiment[] = [
  { id: 'neutral', name: 'The neutral colour', level: 1, ask: 'What colour is cabbage juice in plain water?', needs: ['cabbage', 'water'], color: '#7c3aed', quiz: ['Water on the pH scale is…', 'neutral, about 7', 'a strong acid', 'a strong base'], see: ['The juice stays purple: no colour change.'], why: 'Water is neutral, so the indicator stays purple.' },
  { id: 'acid', name: 'Finding an acid', level: 1, ask: 'Can cabbage juice tell you something is sour?', needs: ['cabbage', ACID], color: '#ec4899', quiz: ['Which of these is also an acid?', 'Orange juice', 'Soap water', 'Baking soda'], why: 'Acids turn red cabbage juice pink or red. Sour foods are usually acids.' },
  { id: 'base', name: 'Finding a base', level: 1, ask: 'What happens to cabbage juice in something soapy?', needs: ['cabbage', BASE], color: '#14b8a6', quiz: ['A blue-green colour tells you the liquid is…', 'a base', 'an acid', 'pure water'], why: 'Bases turn red cabbage juice blue-green.' },
  { id: 'neutralise', name: 'Neutralisation', level: 2, ask: 'Can a base cancel out an acid?', needs: ['cabbage', ACID, BASE], color: '#8b5cf6', fx: ['bubbles'], temp: 27, quiz: ['An acid and a base react to give…', 'a salt and water', 'only oxygen', 'metal'], see: ['Bubbles appear: a gas is being made.', 'The colour moves back towards purple.'], why: 'An acid and a base react to make a salt and water, and the colour goes back towards purple.' },
  { id: 'fizz', name: 'Make a gas', level: 1, ask: 'Can two kitchen things make bubbles?', needs: [ACID, 'soda'], color: '#fef9c3', fx: ['bubbles'], temp: 18, quiz: ['Which gas is in the bubbles?', 'Carbon dioxide', 'Oxygen', 'Nitrogen'], why: 'The acid reacts with baking soda and gives off carbon dioxide gas. That is what makes cakes rise.' },
  { id: 'chalk', name: 'Acid rain on stone', level: 2, ask: 'What could acid rain do to a limestone statue?', needs: ['chalk', ACID], color: '#f5f5f4', fx: ['bubbles'], quiz: ['What protects limestone buildings?', 'Cleaner air', 'More smoke', 'Washing them in acid'], why: 'Acid slowly eats chalk and limestone, releasing carbon dioxide. Clean air protects old buildings.' },
  { id: 'curds', name: 'Curdling milk', level: 1, ask: 'What does sour juice do to milk?', needs: ['milk', ACID], color: '#fefce8', fx: ['curds'], quiz: ['What clumps to make curds?', 'Milk protein', 'Water', 'Air'], why: 'Acid makes the milk protein clump together into curds. This is how paneer starts.' },
  { id: 'paneer', name: 'Separate the curds', level: 2, ask: 'Can you get the solid part out of curdled milk?', needs: ['milk', ACID], action: 'filter', color: '#fef9c3', fx: ['filtered', 'curds'], quiz: ['What passes through the filter?', 'Whey', 'The curds', 'Nothing'], see: ['White curds have formed.', 'The filter paper holds them back. The watery whey passes through.'], why: 'The filter holds back the solid curds and lets the watery whey through.' },
  { id: 'starch', name: 'The starch test', level: 1, ask: 'How can you tell if a food has starch?', needs: ['iodine', STARCH], color: '#1e1b4b', quiz: ['A blue-black colour means there is…', 'starch', 'sugar', 'salt'], why: 'Iodine turns blue-black when it meets starch.' },
  { id: 'vitc', name: 'Vitamin C detective', level: 3, ask: 'Can lemon juice undo the blue-black colour?', needs: ['iodine', STARCH, 'lemon'], color: '#fef08a', quiz: ['Which would fade the colour fastest?', 'Juice with more vitamin C', 'Plain water', 'Cooking oil'], why: 'Vitamin C changes iodine into a colourless form, so the dark colour fades. Scientists use this to measure vitamin C.' },
  { id: 'elephant', name: 'Elephant toothpaste', level: 3, ask: 'Can a tiny fungus make a mountain of foam?', needs: ['peroxide', 'soap', 'yeast'], color: '#fbcfe8', fx: ['foam', 'bubbles'], temp: 45, quiz: ['The beaker gets warm. The reaction…', 'gives out heat', 'takes in heat', 'does nothing'], why: 'Yeast has an enzyme that splits peroxide into water and oxygen very fast. The soap traps the oxygen as foam.' },
  { id: 'breath', name: 'Testing your breath', level: 2, ask: 'What gas do you breathe out?', needs: ['limewater'], action: 'blow', color: '#e7e5e4', fx: ['cloudy', 'bubbles'], quiz: ['Limewater turns milky when it meets…', 'carbon dioxide', 'oxygen', 'water vapour'], why: 'Carbon dioxide turns limewater milky. It is the test for that gas.' },
  { id: 'copper', name: 'Copper from a blue liquid', level: 3, ask: 'What happens to an iron nail left in copper sulphate?', needs: ['copper', 'nail'], action: 'wait', color: '#5eead4', fx: ['copper'], temp: 30, quiz: ['Why does copper coat the nail?', 'Iron is more reactive than copper', 'Copper is magnetic', 'The nail melts'], why: 'Iron is more reactive than copper, so it takes copper’s place. Brown copper coats the nail and the blue fades.' },
  { id: 'rust', name: 'How things rust', level: 2, ask: 'What makes an iron nail go rusty?', needs: ['nail', 'water', 'salt'], action: 'wait', color: '#fdba74', fx: ['rust'], quiz: ['Which would stop a nail rusting?', 'Painting it', 'Leaving it in salt water', 'Spraying it daily'], why: 'Iron, water and oxygen make rust, and salt speeds it up. That is why bikes near the sea are painted and oiled.' },
  { id: 'crystals', name: 'Grow salt crystals', level: 2, ask: 'Can you get salt back out of salt water?', needs: ['salt', 'water'], action: 'heat', color: '#e0f2fe', fx: ['steam', 'crystals'], temp: 100, quiz: ['Where did the water go?', 'It became vapour', 'It turned into salt', 'Through the glass'], why: 'The water evaporates and leaves the salt behind as crystals. Sea salt is made this way with sunshine.' },
  { id: 'caramel', name: 'Heating sugar', level: 2, ask: 'Is melting sugar only melting?', needs: ['sugar'], action: 'heat', color: '#92400e', fx: ['char', 'bubbles'], temp: 170, quiz: ['Caramel is a…', 'chemical change', 'physical change', 'change of shape only'], deposit: '#92400e', see: ['The white sugar melts.', 'It bubbles and turns brown.'], why: 'Heat breaks sugar into new brown substances. It is a chemical change: you cannot get the sugar back by cooling.' },
  { id: 'boil', name: 'Water to vapour', level: 1, ask: 'Where does water go when it boils?', needs: ['water'], action: 'heat', color: '#bae6fd', fx: ['steam', 'bubbles'], temp: 100, quiz: ['At sea level water boils at about…', '100 °C', '40 °C', '500 °C'], why: 'Heat turns liquid water into water vapour. Cool it and it becomes water again: a physical change.' },
  { id: 'density', name: 'A rainbow tower', level: 2, ask: 'Can three liquids stack on top of each other?', needs: ['honey', 'water', 'oil'], fx: ['layers'], quiz: ['The densest liquid ends up…', 'at the bottom', 'on top', 'in the middle'], why: 'Honey is denser than water, and water is denser than oil, so they settle in that order.' },
  { id: 'separate', name: 'Oil and water', level: 1, ask: 'If you stir hard enough, will oil mix with water?', needs: ['oil', 'water'], action: 'stir', fx: ['layers'], quiz: ['Why does spilt oil float on the sea?', 'It is less dense than water', 'It is heavier than water', 'It dissolves'], see: ['The oil will not mix in.', 'It floats on top in its own layer.'], why: 'Oil and water do not mix. This is why an oil spill floats on the sea.' },
  { id: 'emulsion', name: 'Soap to the rescue', level: 3, ask: 'What can help oil and water mix?', needs: ['oil', 'water', 'soap'], action: 'stir', color: '#d9f99d', fx: ['cloudy'], quiz: ['Soap can hold on to…', 'both oil and water', 'only water', 'only air'], see: ['The oil and water become one cloudy liquid.', 'No separate oil layer forms.'], why: 'Soap has one end that likes water and one that likes oil, so it breaks oil into tiny drops. That is how washing works.' },
  { id: 'sand', name: 'Clean the muddy water', level: 1, ask: 'How can you get sand out of water?', needs: ['sand', 'water'], action: 'filter', color: '#bae6fd', fx: ['filtered'], quiz: ['Filtering separates…', 'solids that do not dissolve', 'salt from water', 'two gases'], see: ['The filter paper holds back the sand.', 'Clear water passes through.'], why: 'Sand does not dissolve, so filter paper catches it. Water works use sand beds in the same way.' },
  { id: 'chroma', name: 'Hidden colours', level: 2, ask: 'Is black ink really black?', needs: ['ink', 'water'], action: 'paper', fx: ['chroma'], quiz: ['Why do the colours separate?', 'They travel at different speeds', 'The paper paints them', 'Heat splits them'], why: 'Black ink is a mix of dyes. Water carries each one up the paper at a different speed. This is chromatography.' },
  { id: 'turmeric', name: 'The kitchen indicator', level: 1, ask: 'What happens when a yellow spice meets soap?', needs: ['turmeric', BASE, 'water'], color: '#b91c1c', quiz: ['A yellow stain on a shirt turns red with soap because soap is…', 'a base', 'an acid', 'neutral'], why: 'Turmeric is a natural indicator: yellow in acids and water, red-brown in bases.' },
  { id: 'tea', name: 'Why lemon tea turns pale', level: 1, ask: 'Does lemon change the colour of tea?', needs: ['tea', ACID], color: '#f59e0b', quiz: ['The tea turns paler because its colour chemicals…', 'react with the acid', 'evaporate', 'freeze'], why: 'The colour chemicals in tea change in an acid, so it looks much lighter. Tea is an indicator too.' },
  { id: 'shell', name: 'The softening shell', level: 2, ask: 'What does vinegar do to an egg shell?', needs: ['eggshell', ACID], action: 'wait', color: '#fef9c3', fx: ['bubbles', 'soften'], quiz: ['An egg shell is mostly…', 'calcium carbonate', 'iron', 'sugar'], see: ['Bubbles appear: a gas is being made.', 'The shell slowly gets smaller.'], why: 'The acid slowly dissolves the calcium carbonate and gives off bubbles. Acids can harm shells of sea creatures too.' },
  { id: 'oobleck', name: 'Solid or liquid?', level: 2, ask: 'Can something be runny and hard at once?', needs: ['cornflour', 'water'], action: 'stir', color: '#fefce8', fx: ['cloudy'], quiz: ['When you hit oobleck quickly it feels…', 'hard', 'hotter', 'like gas'], see: ['The mixture turns thick and milky white.'], why: 'Cornflour grains jam together when pushed fast and slide apart when moved slowly. It is called a non-Newtonian fluid.' },
  { id: 'epsom', name: 'Needle crystals', level: 2, ask: 'Do all salts make the same shape of crystal?', needs: ['epsom', 'water'], action: 'heat', color: '#e0f2fe', temp: 90, fx: ['steam', 'crystals'], quiz: ['Crystal shape depends on…', 'how the particles stack', 'the colour of the beaker', 'the person'], why: 'Each substance stacks its particles its own way. Epsom salt grows long needles, table salt grows little cubes.' },
  { id: 'melt', name: 'Ice to water', level: 1, ask: 'What happens to ice when you warm it?', needs: ['ice'], action: 'heat', color: '#bae6fd', temp: 20, quiz: ['Melting is a…', 'physical change', 'chemical change', 'kind of burning'], fx: ['melt'], see: ['The ice melts.', 'The solid has become liquid water.'], why: 'Heat lets the particles of ice move about, so the solid becomes a liquid. It can freeze again.' },
  { id: 'cold', name: 'Colder than ice', level: 2, ask: 'Can you make ice even colder without a freezer?', needs: ['ice', 'salt'], temp: -10, color: '#e0f2fe', quiz: ['Why is salt spread on icy roads?', 'It makes ice melt below 0 °C', 'It heats the road', 'It adds grip only'], fx: ['melt'], see: ['The ice starts melting into slush.', 'The thermometer drops to -10 °C.'], why: 'Salt lowers the freezing point. The melting ice takes heat from around it, so the mixture drops well below zero.' },
  { id: 'raisins', name: 'Dancing raisins', level: 1, ask: 'Can raisins swim up and down by themselves?', needs: ['raisins', 'fizzy'], fx: ['bubbles'], color: '#cffafe', quiz: ['What lifts the raisins?', 'Gas bubbles stuck to them', 'A magnet', 'Heat'], see: ['Bubbles cling to the raisins.', 'The raisins ride up, then sink again.'], why: 'Carbon dioxide bubbles cling to the wrinkles and lift each raisin. At the top the bubbles pop and it sinks again.' },
  { id: 'pepper', name: 'Running pepper', level: 1, ask: 'Why does pepper flee from soap?', needs: ['pepper', 'water', 'soap'], color: '#bae6fd', quiz: ['Soap changes the water’s…', 'surface tension', 'boiling point', 'weight'], see: ['The pepper races away to the edges.'], why: 'Water has a stretchy surface. Soap weakens it where it lands, and the stronger surface around pulls the pepper away.' },
  { id: 'brown', name: 'The browning apple', level: 1, ask: 'Why does a cut apple turn brown?', needs: ['apple'], action: 'wait', quiz: ['The apple browns because it meets…', 'oxygen in the air', 'darkness', 'glass'], fx: ['browned'], see: ['The pale slice turns brown.'], why: 'Chemicals in the apple react with oxygen from the air. It is an oxidation, like slow rusting.' },
  { id: 'fresh', name: 'Keep it fresh', level: 2, ask: 'How can you stop an apple going brown?', needs: ['apple', 'lemon'], action: 'wait', color: '#fef9c3', quiz: ['Lemon juice protects the apple using…', 'acid and vitamin C', 'its yellow colour', 'sugar'], see: ['The slice stays pale. It does not turn brown.'], why: 'Acid and vitamin C stop the browning reaction. Cooks do this with fruit salad.' },
  { id: 'magnet', name: 'Pull out the iron', level: 1, ask: 'How can you separate iron from sand?', needs: ['filings', 'sand'], action: 'magnet', quiz: ['Which would a magnet also pull out?', 'A steel clip', 'A plastic bead', 'A wooden chip'], see: ['The iron filings jump to the magnet.', 'The sand stays behind.'], why: 'Iron is magnetic and sand is not. Recycling centres use giant magnets to sort metals.' },
  { id: 'bubblegas', name: 'What is in the fizz?', level: 2, ask: 'Which gas makes soda water fizzy?', needs: ['limewater', 'fizzy'], color: '#e7e5e4', fx: ['cloudy', 'bubbles'], quiz: ['The limewater test shows the fizz is…', 'carbon dioxide', 'hydrogen', 'oxygen'], why: 'The limewater turns milky, so the gas in the drink is carbon dioxide, the same gas you breathe out.' },
  { id: 'sodium', name: 'Sodium meets water', level: 3, ask: 'What happens when a soft metal touches water?', needs: ['sodium', 'water'], color: '#dbeafe', fx: ['skate', 'flame', 'bubbles'], flame: '#fbbf24', temp: 55, demo: true, quiz: ['Sodium and water give…', 'sodium hydroxide and hydrogen', 'salt and oxygen', 'nothing at all'], why: 'Sodium is so reactive that it pushes hydrogen out of water. The heat melts it into a silver ball that skates about. The hydrogen can catch fire and burns yellow-orange, the colour of sodium, leaving sodium hydroxide behind.' },
  { id: 'sodiumpink', name: 'Follow the pink trail', level: 3, ask: 'How can you prove sodium leaves a base behind?', needs: ['sodium', 'water', 'phenol'], color: '#f472b6', fx: ['skate', 'flame', 'bubbles'], flame: '#fbbf24', temp: 55, demo: true, quiz: ['Pink phenolphthalein shows…', 'a base', 'an acid', 'pure water'], why: 'A pink trail follows the sodium: phenolphthalein turns pink where sodium hydroxide, a base, has formed.' },
  { id: 'potassium', name: 'The lilac flame', level: 3, ask: 'Is potassium livelier than sodium?', needs: ['potassium', 'water'], color: '#dbeafe', fx: ['skate', 'flame', 'bubbles'], temp: 80, flame: '#c084fc', demo: true, quiz: ['Going down Group 1, metals get…', 'more reactive', 'less reactive', 'magnetic'], why: 'Potassium reacts so fast that the hydrogen catches fire and burns with a lilac flame. Metals get more reactive as you go down the group.' },
  { id: 'lithium', name: 'The gentle one', level: 2, ask: 'Does every Group 1 metal behave the same?', needs: ['lithium', 'water'], color: '#e0f2fe', fx: ['skate', 'bubbles'], temp: 35, demo: true, quiz: ['Why does lithium float?', 'It is less dense than water', 'It is magnetic', 'It is hollow'], why: 'Lithium fizzes steadily as it floats. It is in the same family as sodium but reacts more calmly.' },
  { id: 'calcium', name: 'Calcium in water', level: 2, ask: 'Does a metal from your bones react with water?', needs: ['calcium', 'water'], color: '#e7e5e4', fx: ['bubbles', 'cloudy'], temp: 45, quiz: ['The gas in the bubbles is…', 'hydrogen', 'oxygen', 'carbon dioxide'], why: 'Calcium sinks and fizzes, giving off hydrogen. The water turns milky because calcium hydroxide does not fully dissolve.' },
  { id: 'mgacid', name: 'Metal meets acid', level: 2, ask: 'What happens to magnesium in acid?', needs: ['magnesium', STRONG_ACID], color: '#f0f9ff', fx: ['bubbles'], temp: 48, quiz: ['Metal + acid gives…', 'a salt and hydrogen', 'only water', 'oxygen'], see: ['Bubbles of hydrogen gas pour out.', 'The magnesium shrinks and disappears.', 'The thermometer climbs to 48 °C: heat is given out.'], why: 'Magnesium fizzes fiercely and vanishes, giving hydrogen gas and a salt. The beaker gets warm.' },
  { id: 'znacid', name: 'A steady fizz', level: 2, ask: 'Do all metals fizz at the same speed?', needs: ['zinc', STRONG_ACID], color: '#f0f9ff', fx: ['bubbles'], temp: 32, quiz: ['Which is more reactive?', 'Magnesium', 'Zinc', 'They are equal'], why: 'Zinc fizzes more slowly than magnesium because it is less reactive.' },
  { id: 'feacid', name: 'Iron in acid', level: 2, ask: 'What colour does iron turn an acid?', needs: ['filings', STRONG_ACID], color: '#bbf7d0', fx: ['bubbles'], temp: 29, quiz: ['The pale green colour is from…', 'an iron salt', 'rust', 'the glass'], why: 'Iron reacts slowly with acid, giving hydrogen and a pale green iron salt.' },
  { id: 'cuacid', name: 'The metal that stays', level: 2, ask: 'Will copper fizz in acid?', needs: ['cumetal', STRONG_ACID], color: '#f0f9ff', quiz: ['Copper does not fizz because it is…', 'less reactive than hydrogen', 'a gas', 'magnetic'], see: ['No bubbles at all.', 'The copper just sits there, unchanged.'], why: 'Nothing fizzes. Copper is below hydrogen in the reactivity series, so it cannot push hydrogen out of an acid.' },
  { id: 'pop', name: 'The squeaky pop', level: 3, ask: 'How do you know a gas is hydrogen?', needs: ['magnesium|zinc', STRONG_ACID], action: 'splint', color: '#f0f9ff', fx: ['bubbles', 'flame'], temp: 40, flame: '#fb923c', quiz: ['A squeaky pop means the gas is…', 'hydrogen', 'oxygen', 'carbon dioxide'], see: ['Bubbles of hydrogen gas pour out.', 'Squeaky pop! The hydrogen burns at the splint.'], why: 'A burning splint at the mouth of the beaker makes a squeaky pop. That is the test for hydrogen.' },
  { id: 'znswap', name: 'Zinc takes over', level: 3, ask: 'Can zinc pull copper out of a blue solution?', needs: ['zinc', 'copper'], action: 'wait', color: '#e0f2fe', fx: ['precip'], temp: 34, deposit: '#b45309', quiz: ['The blue fades because copper…', 'leaves the solution', 'evaporates', 'becomes a gas'], see: ['A brown solid, copper, builds up at the bottom.', 'The blue colour fades.'], why: 'Zinc is more reactive than copper, so it takes copper’s place. The blue fades and brown copper appears.' },
  { id: 'silvertree', name: 'Grow a silver tree', level: 3, ask: 'Can copper make silver appear?', needs: ['cumetal', 'silver'], action: 'wait', color: '#93c5fd', fx: ['tree'], quiz: ['The solution turns blue because of…', 'dissolved copper', 'ink', 'silver'], why: 'Copper is more reactive than silver, so silver comes out as shining needles and the solution turns blue.' },
  { id: 'chloride', name: 'The chloride test', level: 2, ask: 'How can you find salt hiding in water?', needs: ['silver', 'salt'], color: '#f1f5f9', fx: ['precip', 'cloudy'], deposit: '#f8fafc', quiz: ['A solid made from two solutions is a…', 'precipitate', 'vapour', 'element'], why: 'Silver and chloride join to make silver chloride, a white solid that does not dissolve.' },
  { id: 'golden', name: 'Golden rain', level: 3, ask: 'Can two clear liquids make gold colour?', needs: ['lead', 'ki'], color: '#fde047', fx: ['precip', 'cloudy'], deposit: '#facc15', demo: true, quiz: ['The yellow solid is…', 'lead iodide', 'real gold', 'sugar'], why: 'Lead iodide forms as a bright yellow solid. It looks like gold, but it is poisonous.' },
  { id: 'bluesolid', name: 'A blue jelly', level: 2, ask: 'What happens when a base meets copper sulphate?', needs: ['copper', 'naoh'], color: '#bae6fd', fx: ['precip', 'cloudy'], deposit: '#38bdf8', quiz: ['A blue solid tells you there is…', 'copper', 'iron', 'sodium'], why: 'Copper hydroxide forms as a pale blue solid. Each metal gives its own colour, so this is a test for metals.' },
  { id: 'brownsolid', name: 'A rusty brown solid', level: 3, ask: 'Which metal makes a brown solid?', needs: ['ferric', 'naoh'], color: '#fdba74', fx: ['precip', 'cloudy'], deposit: '#9a3412', quiz: ['This brown solid contains…', 'iron', 'copper', 'zinc'], why: 'Iron(III) hydroxide is rusty brown.' },
  { id: 'greensolid', name: 'A green solid', level: 3, ask: 'Do two kinds of iron salt look different?', needs: ['ferrous', 'naoh'], color: '#d9f99d', fx: ['precip', 'cloudy'], deposit: '#4d7c0f', quiz: ['Iron(II) with a base gives a…', 'green solid', 'blue solid', 'white gas'], why: 'Iron(II) hydroxide is dirty green. Left in air it slowly turns brown.' },
  { id: 'sulphate', name: 'The sulphate test', level: 3, ask: 'How do you test for a sulphate?', needs: ['barium', 'h2so4|epsom'], color: '#f8fafc', fx: ['precip', 'cloudy'], deposit: '#ffffff', quiz: ['A white solid with barium means…', 'sulphate is present', 'the water is pure', 'it is an acid'], why: 'Barium sulphate is a white solid. Hospitals use it to make the gut show up on X-rays.' },
  { id: 'limestone', name: 'Make chalk yourself', level: 2, ask: 'Can two clear liquids make chalk?', needs: ['cacl2', 'washsoda', 'water'], color: '#f5f5f4', fx: ['precip', 'cloudy'], deposit: '#f5f5f4', quiz: ['Chalk is…', 'calcium carbonate', 'sodium chloride', 'iron oxide'], why: 'Calcium and carbonate join to make calcium carbonate, the same stuff as chalk and limestone.' },
  { id: 'carbonate', name: 'Washing soda and acid', level: 1, ask: 'What do carbonates do in acid?', needs: ['washsoda', 'hcl|vinegar'], color: '#e0f2fe', fx: ['bubbles'], quiz: ['Carbonate + acid gives off…', 'carbon dioxide', 'hydrogen', 'oxygen'], why: 'Every carbonate fizzes in acid and gives off carbon dioxide.' },
  { id: 'catalyst', name: 'A helper that is not used up', level: 3, ask: 'Can a black powder speed up a reaction?', needs: ['peroxide', 'mno2'], color: '#52525b', fx: ['bubbles'], temp: 42, quiz: ['A catalyst…', 'speeds a reaction but is not used up', 'is eaten by the reaction', 'only cools things'], why: 'Manganese dioxide is a catalyst: peroxide splits into water and oxygen much faster, and the powder is still there afterwards.' },
  { id: 'relight', name: 'Relight the splint', level: 3, ask: 'How do you test for oxygen?', needs: ['peroxide', 'mno2'], action: 'splint', color: '#52525b', fx: ['bubbles', 'flame'], temp: 42, flame: '#fde047', quiz: ['Oxygen makes a glowing splint…', 'relight', 'go out', 'turn green'], see: ['Bubbles of oxygen pour out.', 'The glowing splint bursts back into flame.'], why: 'A glowing splint bursts back into flame in oxygen.' },
  { id: 'fog', name: 'Cauldron fog', level: 1, ask: 'What happens to dry ice in water?', needs: ['dryice', 'water'], color: '#e0f2fe', fx: ['fog', 'bubbles'], temp: 5, quiz: ['Solid straight to gas is called…', 'sublimation', 'melting', 'filtering'], why: 'Dry ice turns straight from solid to gas. The cold gas makes water droplets in the air, which we see as fog.' },
  { id: 'dryacid', name: 'A gas that makes acid', level: 3, ask: 'Does carbon dioxide change an indicator?', needs: ['universal', 'dryice'], color: '#f59e0b', fx: ['fog', 'bubbles'], temp: 5, quiz: ['Extra carbon dioxide in the sea makes it…', 'more acidic', 'more salty', 'hotter only'], why: 'Carbon dioxide dissolves to make a weak acid, so the indicator moves from green towards orange. The oceans are doing this too.' },
  { id: 'pink', name: 'Turn it pink', level: 1, ask: 'What does phenolphthalein do in a base?', needs: ['phenol', 'naoh|washsoda|ammonia'], color: '#ec4899', quiz: ['Phenolphthalein turns pink in…', 'a base', 'an acid', 'oil'], why: 'It is clear in acids and water but bright pink in a base.' },
  { id: 'titration', name: 'Make the pink vanish', level: 3, ask: 'Can an acid switch the colour off?', needs: ['phenol', 'naoh', STRONG_ACID], color: '#f8fafc', temp: 31, quiz: ['The pink goes because the base was…', 'neutralised', 'boiled away', 'filtered'], see: ['No pink colour: the acid has cancelled the base.', 'The thermometer climbs to 31 °C: heat is given out.'], why: 'The acid neutralises the base, so the pink disappears. Chemists call measuring this a titration.' },
  { id: 'uniacid', name: 'Rainbow: red end', level: 1, ask: 'What colour is a strong acid?', needs: ['universal', STRONG_ACID], color: '#dc2626', quiz: ['A pH of 1 is…', 'strongly acidic', 'neutral', 'strongly basic'], why: 'Universal indicator turns red in a strong acid: pH about 1.' },
  { id: 'uniweak', name: 'Rainbow: orange', level: 2, ask: 'Is kitchen acid as strong as lab acid?', needs: ['universal', 'vinegar|lemon'], color: '#f97316', quiz: ['Vinegar is a…', 'weak acid', 'strong acid', 'base'], why: 'Weak acids turn the indicator orange rather than deep red.' },
  { id: 'uniwater', name: 'Rainbow: green middle', level: 1, ask: 'What colour is neutral?', needs: ['universal', 'water'], color: '#22c55e', quiz: ['Neutral on the pH scale is…', '7', '0', '14'], see: ['The indicator stays green: no colour change.'], why: 'Green means neutral, pH 7.' },
  { id: 'unibase', name: 'Rainbow: purple end', level: 1, ask: 'What colour is a strong base?', needs: ['universal', 'naoh'], color: '#6d28d9', quiz: ['A pH of 13 is…', 'strongly basic', 'neutral', 'acidic'], why: 'Purple means a strong base, pH about 13.' },
  { id: 'deepblue', name: 'The royal blue', level: 3, ask: 'What does ammonia do to copper sulphate?', needs: ['copper', 'ammonia'], color: '#1e3a8a', quiz: ['The new colour means…', 'a new compound formed', 'water was added', 'the glass changed'], why: 'Ammonia wraps around the copper particles and makes a deep royal blue.' },
  { id: 'purplespread', name: 'Colour on the move', level: 1, ask: 'Will a purple crystal spread without stirring?', needs: ['permanganate', 'water'], action: 'wait', color: '#a21caf', quiz: ['Spreading without stirring is…', 'diffusion', 'filtering', 'melting'], fx: ['spread'], see: ['Deep purple sits at the bottom.', 'Without any stirring, the colour spreads through all the water.'], why: 'Particles are always moving, so the colour spreads by itself. This is diffusion.' },
  { id: 'vanish', name: 'The vanishing purple', level: 3, ask: 'Can lemon juice remove a purple colour?', needs: ['permanganate', 'lemon'], color: '#fefce8', quiz: ['The purple vanishes because it…', 'has reacted', 'evaporated', 'sank'], why: 'Vitamin C and citric acid change permanganate into an almost colourless form.' },
  { id: 'mgburn', name: 'Dazzling light', level: 1, ask: 'What does magnesium look like when it burns?', needs: ['magnesium'], action: 'burn', color: '#f8fafc', fx: ['flame'], temp: 600, flame: '#ffffff', quiz: ['Burning joins magnesium with…', 'oxygen', 'nitrogen only', 'water'], see: ['A blinding white flame.'], why: 'Magnesium burns with a blinding white flame and leaves white magnesium oxide. Never look straight at it.' },
  { id: 'fna', name: 'Flame test: yellow', level: 2, ask: 'What colour flame does salt give?', needs: ['salt'], action: 'burn', fx: ['flame'], temp: 500, flame: '#facc15', quiz: ['A bright yellow flame shows…', 'sodium', 'copper', 'strontium'], see: ['The flame turns yellow.'], why: 'Sodium gives a strong yellow flame. Some street lamps used to glow with sodium.' },
  { id: 'fk', name: 'Flame test: lilac', level: 2, ask: 'Which salt burns lilac?', needs: ['kcl'], action: 'burn', fx: ['flame'], temp: 500, flame: '#c084fc', quiz: ['A lilac flame shows…', 'potassium', 'sodium', 'calcium'], see: ['The flame turns lilac.'], why: 'Potassium gives a lilac flame.' },
  { id: 'fcu', name: 'Flame test: blue-green', level: 2, ask: 'Which salt burns blue-green?', needs: ['cucl'], action: 'burn', fx: ['flame'], temp: 500, flame: '#2dd4bf', quiz: ['A blue-green flame shows…', 'copper', 'potassium', 'lithium'], see: ['The flame turns blue-green.'], why: 'Copper gives a blue-green flame.' },
  { id: 'fsr', name: 'Flame test: firework red', level: 2, ask: 'What makes a firework red?', needs: ['srcl'], action: 'burn', fx: ['flame'], temp: 500, flame: '#ef4444', quiz: ['Firework colours come from…', 'metal salts', 'paint', 'water'], see: ['The flame turns bright red.'], why: 'Strontium gives a bright red flame. Fireworks use metal salts for their colours.' },
  { id: 'fli', name: 'Flame test: crimson', level: 2, ask: 'What colour is lithium in a flame?', needs: ['licl'], action: 'burn', fx: ['flame'], temp: 500, flame: '#e11d48', quiz: ['Flame colours tell us which…', 'metal is there', 'acid is there', 'shape it is'], see: ['The flame turns crimson.'], why: 'Lithium gives a crimson flame.' },
  { id: 'fca', name: 'Flame test: brick red', level: 2, ask: 'What colour is calcium in a flame?', needs: ['cacl2'], action: 'burn', fx: ['flame'], temp: 500, flame: '#f97316', quiz: ['An orange-red flame shows…', 'calcium', 'copper', 'potassium'], see: ['The flame turns orange-red.'], why: 'Calcium gives an orange-red flame.' },
  { id: 'sparks', name: 'Sparkler sparks', level: 1, ask: 'Can iron burn?', needs: ['filings'], action: 'burn', fx: ['flame'], temp: 700, flame: '#fb923c', quiz: ['Small pieces burn faster because they have…', 'more surface', 'more colour', 'less iron'], see: ['Bright orange sparks fly.'], why: 'Tiny pieces of iron have lots of surface, so they burn as orange sparks. That is how a sparkler works.' },
  { id: 'coal', name: 'Glowing carbon', level: 1, ask: 'What gas does burning charcoal make?', needs: ['charcoal'], action: 'burn', fx: ['flame'], temp: 650, flame: '#f97316', quiz: ['Burning carbon makes…', 'carbon dioxide', 'oxygen', 'hydrogen'], see: ['The charcoal glows and burns orange.'], why: 'Carbon joins with oxygen to make carbon dioxide. Burning coal and wood adds it to the air.' },
  { id: 'ironsulphide', name: 'A brand new substance', level: 3, ask: 'Can you still pull iron out after heating it with sulphur?', needs: ['filings', 'sulphur'], action: 'heat', color: '#18181b', fx: ['char'], temp: 400, deposit: '#18181b', demo: true, quiz: ['Iron sulphide is a…', 'compound', 'mixture', 'element'], see: ['The mixture gets very hot.', 'The dark and yellow powders become one black solid.'], why: 'Heating joins them into iron sulphide, a black solid that a magnet cannot separate. A compound is not a mixture.' },
  { id: 'cuo', name: 'Green turns black', level: 2, ask: 'What does heat do to copper carbonate?', needs: ['cucarb'], action: 'heat', fx: ['char', 'bubbles'], temp: 290, deposit: '#18181b', quiz: ['Breaking down with heat is…', 'thermal decomposition', 'filtering', 'melting'], see: ['The green powder turns black.', 'Bubbles of gas escape from the powder.'], why: 'Heat breaks it into black copper oxide and carbon dioxide. This is thermal decomposition.' },
  { id: 'smoke', name: 'Vanishing crystals', level: 3, ask: 'Can a solid turn to white smoke and back?', needs: ['nh4cl'], action: 'heat', fx: ['fog'], temp: 340, quiz: ['This change can be…', 'reversed', 'never reversed', 'seen only in water'], why: 'Ammonium chloride splits into gases when heated, and they join again as white solid where it is cooler.' },
  { id: 'coldpack', name: 'An instant cold pack', level: 2, ask: 'Can dissolving make things cold?', needs: ['nh4cl', 'water'], color: '#e0f2fe', temp: 8, quiz: ['A change that takes in heat is…', 'endothermic', 'exothermic', 'magnetic'], why: 'Dissolving ammonium chloride takes heat from the water. This is an endothermic change.' },
  { id: 'hotpack', name: 'An instant hot pack', level: 2, ask: 'Can dissolving make things hot?', needs: ['cacl2', 'water'], color: '#e0f2fe', fx: [], temp: 58, quiz: ['A change that gives out heat is…', 'exothermic', 'endothermic', 'neither'], why: 'Calcium chloride gives out heat as it dissolves. This is exothermic.' },
  { id: 'slime', name: 'Make slime', level: 1, ask: 'Can glue become something stretchy?', needs: ['pvaglue', 'borax'], action: 'stir', color: '#86efac', fx: ['slime'], quiz: ['Slime forms because molecules…', 'link together', 'break apart', 'boil'], why: 'Borax links the long glue molecules into a net, so the liquid turns into stretchy slime.' },
  { id: 'magicmilk', name: 'Magic milk', level: 1, ask: 'What makes colours race across milk?', needs: ['milk', 'dye', 'soap'], color: '#f9a8d4', fx: ['cloudy', 'swirl'], quiz: ['Soap is attracted to the milk’s…', 'fat', 'water only', 'colour'], see: ['The colours rush away from the soap.', 'They swirl across the milk.'], why: 'Soap breaks the surface tension and chases the milk fat around, carrying the colours with it.' },
  { id: 'split', name: 'Split water', level: 3, ask: 'Can electricity break water apart?', needs: ['water', 'h2so4|washsoda|epsom'], action: 'electric', color: '#dbeafe', fx: ['bubbles'], quiz: ['Water is made of hydrogen and…', 'oxygen', 'carbon', 'nitrogen'], see: ['Bubbles rise from both wires.', 'One wire makes about twice as many.'], why: 'Electricity splits water into hydrogen at one electrode and oxygen at the other, twice as much hydrogen as oxygen.' },
  { id: 'plate', name: 'Electroplating', level: 3, ask: 'Can electricity coat a nail with copper?', needs: ['copper', 'nail'], action: 'electric', color: '#3b82f6', fx: ['copper'], quiz: ['Electroplating needs…', 'an electric current', 'a magnet', 'sunlight'], why: 'The current carries copper from the solution on to the nail. Jewellery and taps are plated like this.' },
]

export const EXPERIMENT_COINS = { 1: 10, 2: 15, 3: 25 } as const

const fits = (need: string, item: string) => need.split('|').includes(item)

/** which experiment this beaker performs, if any; the most detailed one wins */
export function findExperiment(items: string[], action?: Action): Experiment | undefined {
  return EXPERIMENTS.filter(
    (e) =>
      e.action === action &&
      e.needs.every((n) => items.some((i) => fits(n, i))) &&
      // water and colouring never get in the way (nor an indicator watching a metal react); anything else extra spoils the experiment
      items.every((i) => i === 'water' || i === 'dye' || (i in ALKALI && e.needs.some((n) => METALS.includes(n))) || e.needs.some((n) => fits(n, i))),
  ).sort((a, b) => b.needs.length - a.needs.length)[0]
}

/** metals that react with water itself: handled only by a teacher */
export const REACTIVE = ['sodium', 'potassium', 'lithium']
/** metals that leave a base behind in the water */
const METALS = [...REACTIVE, 'calcium']
/** what each indicator turns when they do */
export const ALKALI: Record<string, string> = { phenol: '#ec4899', universal: '#6d28d9', cabbage: '#14b8a6' }
/** all that may share a beaker with one of them */
const WITH_REACTIVE = ['water', 'phenol', 'universal', 'cabbage', 'dye']

/** a reason not to put these together at all */
export function unsafeMix(items: string[]): string | null {
  const metals = items.filter((i) => REACTIVE.includes(i))
  if (!metals.length) return null
  if (metals.length > 1) return 'One reactive metal at a time. Two together is far too violent.'
  if (items.some((i) => i !== metals[0] && !WITH_REACTIVE.includes(i))) return `${SUB[metals[0]].name} may only meet water and an indicator here. With anything else it can explode.`
  return null
}

/** a reason to refuse, when doing this for real would be unsafe */
export function unsafe(items: string[], action: Action): string | null {
  const has = (...ids: string[]) => ids.some((i) => items.includes(i))
  if (['heat', 'burn', 'electric', 'splint'].includes(action) && has(...REACTIVE)) return 'Water-loving metals are never heated, lit or wired up. Water alone is exciting enough.'
  if (action === 'electric' && has('salt', 'hcl', 'cucl', 'barium', 'kcl', 'licl', 'srcl', 'cacl2', 'nh4cl'))
    return 'Electricity through a chloride solution can give off chlorine, a poisonous gas. We never do that.'
  if (action !== 'heat' && action !== 'burn') return null
  if (has('oil')) return 'We never heat cooking oil in this lab. Hot oil can catch fire and water cannot put it out.'
  if (has('peroxide')) return 'Peroxide must not be heated. It breaks apart quickly and can spit hot liquid.'
  if (has('iodine')) return 'Heating iodine makes a vapour you should not breathe.'
  if (has('copper')) return 'Do not heat copper sulphate here: it can spit. Let it react on its own.'
  if (has('lead', 'silver', 'barium')) return 'This salt is poisonous or gives off harmful fumes when heated.'
  if (has('hcl', 'h2so4', 'naoh', 'ammonia')) return 'We do not boil strong acids or bases: the fumes and splashes can hurt you.'
  if (has('sulphur') && !has('filings')) return 'Burning sulphur on its own makes a choking gas. Heat it only with iron, a little at a time.'
  return null
}

/** what pH paper would read, or null when there is no watery mixture to test */
export function phOf(items: string[]): number | null {
  // paper dipped into dry powder reads nothing
  if (items.every((i) => SUB[i]?.solid)) return null
  if (items.includes('water') && items.some((i) => [...REACTIVE, 'calcium'].includes(i))) return 12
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
  const strong = ['ink', 'permanganate', 'copper', 'ferric', 'cabbage', 'iodine', 'universal', 'dye', 'ferrous', 'tea', 'honey'].filter((i) => items.includes(i))
  const from = strong.length ? strong : items.filter((i) => !SUB[i].solid)
  return from.length ? mix(from.map((i) => SUB[i].color)) : '#e0f2fe'
}

/** used up or harmful things that must not go down the sink */
export const needsWasteJar = (items: string[]) => items.some((i) => ['copper', 'iodine', 'limewater', 'silver', 'lead', 'barium', 'permanganate', 'ferric', 'mno2', 'h2so4', 'hcl', 'naoh', ...REACTIVE].includes(i))

/* ------------------------------------------------------------------ */
/* About each material                                                 */
/* ------------------------------------------------------------------ */

const FORMULA: Record<string, string> = {
  water: 'H₂O', fizzy: 'H₂O + CO₂', vinegar: 'CH₃COOH in water', lemon: 'citric acid C₆H₈O₇', oil: 'fats', honey: 'sugars', milk: 'water, fat, protein', soap: 'soap molecules', pvaglue: '(C₄H₆O₂)ₙ', tea: 'tannins in water',
  soda: 'NaHCO₃', salt: 'NaCl', sugar: 'C₁₂H₂₂O₁₁', flour: 'starch and protein', cornflour: 'starch (C₆H₁₀O₅)ₙ', potato: 'starch and water', sand: 'SiO₂', chalk: 'CaCO₃', eggshell: 'CaCO₃', epsom: 'MgSO₄·7H₂O', ice: 'H₂O (solid)', dryice: 'CO₂ (solid)', charcoal: 'C', sulphur: 'S', borax: 'Na₂B₄O₇·10H₂O',
  nail: 'Fe', filings: 'Fe', sodium: 'Na', potassium: 'K', lithium: 'Li', calcium: 'Ca', magnesium: 'Mg', zinc: 'Zn', cumetal: 'Cu',
  hcl: 'HCl', h2so4: 'H₂SO₄', naoh: 'NaOH', ammonia: 'NH₃ in water', washsoda: 'Na₂CO₃', limewater: 'Ca(OH)₂', cabbage: 'anthocyanin dye',
  iodine: 'I₂ in KI', peroxide: 'H₂O₂', copper: 'CuSO₄', phenol: 'C₂₀H₁₄O₄', universal: 'mixed dyes', silver: 'AgNO₃', lead: 'Pb(NO₃)₂', ki: 'KI', barium: 'BaCl₂', ferric: 'FeCl₃', ferrous: 'FeSO₄', permanganate: 'KMnO₄', mno2: 'MnO₂', cacl2: 'CaCl₂', kcl: 'KCl', licl: 'LiCl', srcl: 'SrCl₂', cucl: 'CuCl₂', cucarb: 'CuCO₃', nh4cl: 'NH₄Cl',
}
export const formulaOf = (id: string) => FORMULA[id] ?? 'a natural mixture'

export type Hazard = 'safe' | 'care' | 'teacher'
export const HAZARD_LABEL: Record<Hazard, string> = { safe: 'Safe to handle', care: 'Handle with care', teacher: 'Teacher only' }
const CARE = ['hcl', 'h2so4', 'naoh', 'ammonia', 'washsoda', 'limewater', 'iodine', 'peroxide', 'copper', 'silver', 'permanganate', 'ferric', 'ferrous', 'mno2', 'cacl2', 'licl', 'srcl', 'cucl', 'cucarb', 'nh4cl', 'sulphur', 'borax', 'dryice', 'phenol', 'calcium', 'magnesium']
export const hazardOf = (id: string): Hazard => (REACTIVE.includes(id) || id === 'lead' || id === 'barium' ? 'teacher' : CARE.includes(id) ? 'care' : 'safe')

/* ------------------------------------------------------------------ */
/* What you see, moment by moment                                      */
/* ------------------------------------------------------------------ */

/** [seconds after it starts, what to look for] */
export type Stage = [number, string]

const METAL_STAGES: Record<string, Stage[]> = {
  sodium: [[0, 'The sodium floats: it is less dense than water.'], [1.2, 'It hisses. Bubbles of hydrogen gas pour out.'], [2.2, 'The heat melts it into a shiny ball that darts about.'], [3.4, 'Fire! The hydrogen catches and burns yellow-orange.'], [6.5, 'The ball gets smaller and smaller.'], [9, 'A last pop. Sodium hydroxide is left in the water.']],
  potassium: [[0, 'The potassium floats on the water.'], [0.6, 'It bursts into a lilac flame straight away.'], [2.5, 'It races about, spitting sparks.'], [9, 'A sharp crack, and it is gone.']],
  lithium: [[0, 'The lithium floats.'], [1.2, 'It fizzes steadily. No flame.'], [5, 'Slowly it gets smaller.'], [9, 'It has all reacted: lithium hydroxide is in the water.']],
}

const FX_STAGES: Partial<Record<Fx, string>> = {
  bubbles: 'Bubbles appear: a gas is being made.',
  foam: 'Foam rushes up and out of the beaker.',
  cloudy: 'The liquid turns cloudy.',
  steam: 'Steam rises: liquid is turning into gas.',
  crystals: 'Crystals are left behind.',
  copper: 'A brown coat of copper builds up.',
  rust: 'Orange rust appears.',
  curds: 'White lumps separate out.',
  chroma: 'The colours climb the paper at different speeds.',
  layers: 'The liquids settle into layers.',
  filtered: 'The filter paper holds back the solid.',
  flame: 'A coloured flame appears.',
  precip: 'A solid forms and sinks to the bottom.',
  fog: 'White fog spills over the rim.',
  tree: 'Silver needles grow on the copper.',
  slime: 'It turns thick and stretchy.',
}

export function stagesOf(e: Experiment): Stage[] {
  const metal = REACTIVE.find((m) => e.needs.includes(m))
  if (metal) return e.id === 'sodiumpink' ? [...METAL_STAGES.sodium.slice(0, 4), [5, 'Look behind it: the water turns pink. A base is forming.'], ...METAL_STAGES.sodium.slice(4)] : METAL_STAGES[metal]
  const seen = e.see ? [...e.see] : (e.fx ?? []).map((f) => FX_STAGES[f]).filter((t): t is string => !!t)
  if (!e.see) {
    if (changesColour(e)) seen.push('Watch the colour change.')
    if (e.temp !== undefined && e.temp >= 30 && !e.action) seen.push(`The thermometer climbs to ${e.temp} °C: heat is given out.`)
    if (e.temp !== undefined && e.temp < 15) seen.push(`The thermometer drops to ${e.temp} °C.`)
    if (!seen.length) seen.push('Look closely: has anything changed?')
  }
  return seen.map((t, i) => [i * 1.3, t])
}

/** whether the liquid ends up a visibly different colour from how it was poured */
function changesColour(e: Experiment) {
  if (!e.color || e.fx?.includes('flame')) return false
  const before = colorOf(e.needs.map((n) => n.split('|')[0]))
  return Math.hypot(...[1, 3, 5].map((i) => parseInt(e.color!.slice(i, i + 2), 16) - parseInt(before.slice(i, i + 2), 16))) > 40
}

/** what a result leaves behind for good; bubbles, flames and fog die away */
const LASTING: Fx[] = ['cloudy', 'crystals', 'copper', 'rust', 'curds', 'layers', 'filtered', 'precip', 'tree', 'slime', 'char', 'melt', 'browned', 'soften']
export const lasting = (e?: Experiment): Fx[] => (e?.fx ?? []).filter((f) => LASTING.includes(f))
