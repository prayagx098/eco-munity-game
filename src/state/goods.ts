/** Things sold at counter 2 (electronics & parts, in the Maker Workshop) and counter 3 (books & cool stuff, in the store) */
export interface Good {
  id: string
  counter: 2 | 3
  name: string
  icon: string
  price: number
  blurb: string
  /** how many carrying slots it takes */
  size: number
  /** the shelf it sits on at the counter */
  group: string
}

export const GOODS: Good[] = [
  // counter 2: electronics and building materials; counter 3: books and other cool stuff
  { id: 'battery', counter: 2, group: 'Power', name: 'Battery pack', icon: '🔋', price: 10, blurb: 'Stores power for your gadgets.', size: 1 },
  { id: 'coincell', counter: 2, group: 'Power', name: 'Coin cell', icon: '🪫', price: 4, blurb: 'A tiny battery for badges and small lights.', size: 1 },
  { id: 'usb', counter: 2, group: 'Power', name: 'USB supply', icon: '🔌', price: 9, blurb: 'Steady power from a socket.', size: 1 },
  { id: 'solar', counter: 2, group: 'Power', name: 'Solar panel', icon: '☀️', price: 25, blurb: 'Turns sunshine into clean power.', size: 2 },
  { id: 'windgen', counter: 2, group: 'Power', name: 'Mini wind turbine', icon: '🌬', price: 22, blurb: 'Makes electricity when the wind blows.', size: 2 },
  { id: 'crank', counter: 2, group: 'Power', name: 'Hand crank', icon: '🔁', price: 14, blurb: 'Turn the handle to make your own power.', size: 1 },
  { id: 'led', counter: 2, group: 'Lights & screens', name: 'LED bulb', icon: '💡', price: 6, blurb: 'Glows using very little energy.', size: 1 },
  { id: 'rgb', counter: 2, group: 'Lights & screens', name: 'Colour LED', icon: '🌈', price: 9, blurb: 'One light that can glow red or green.', size: 1 },
  { id: 'bulb', counter: 2, group: 'Lights & screens', name: 'Lamp bulb', icon: '🔦', price: 4, blurb: 'A simple bulb that works either way round.', size: 1 },
  { id: 'strip', counter: 2, group: 'Lights & screens', name: 'LED strip', icon: '✨', price: 14, blurb: 'A whole row of little lights.', size: 1 },
  { id: 'display', counter: 2, group: 'Lights & screens', name: 'Mini screen', icon: '📟', price: 20, blurb: 'Shows short messages.', size: 1 },
  { id: 'ldr', counter: 2, group: 'Sensors & switches', name: 'Light sensor', icon: '🌗', price: 12, blurb: 'Knows when it is dark or bright.', size: 1 },
  { id: 'pir', counter: 2, group: 'Sensors & switches', name: 'Motion sensor', icon: '📡', price: 14, blurb: 'Notices when someone walks by.', size: 1 },
  { id: 'temp', counter: 2, group: 'Sensors & switches', name: 'Temperature sensor', icon: '🌡', price: 11, blurb: 'Measures how hot it is.', size: 1 },
  { id: 'rainsensor', counter: 2, group: 'Sensors & switches', name: 'Rain sensor', icon: '☔', price: 11, blurb: 'Feels the first drops of rain.', size: 1 },
  { id: 'soil', counter: 2, group: 'Sensors & switches', name: 'Soil sensor', icon: '🪴', price: 11, blurb: 'Tells you when plants are thirsty.', size: 1 },
  { id: 'mic', counter: 2, group: 'Sensors & switches', name: 'Sound sensor', icon: '🎤', price: 12, blurb: 'Hears how noisy it is.', size: 1 },
  { id: 'level', counter: 2, group: 'Sensors & switches', name: 'Water level float', icon: '🌊', price: 9, blurb: 'Floats up when a tank fills.', size: 1 },
  { id: 'smoke', counter: 2, group: 'Sensors & switches', name: 'Smoke sensor', icon: '💨', price: 15, blurb: 'Sniffs for smoke in the air.', size: 1 },
  { id: 'windsensor', counter: 2, group: 'Sensors & switches', name: 'Wind sensor', icon: '🍃', price: 13, blurb: 'Spins faster as the wind grows.', size: 1 },
  { id: 'touch', counter: 2, group: 'Sensors & switches', name: 'Touch pad', icon: '👆', price: 9, blurb: 'Senses a fingertip.', size: 1 },
  { id: 'magnet', counter: 2, group: 'Sensors & switches', name: 'Door magnet switch', icon: '🧲', price: 7, blurb: 'Knows when a door opens.', size: 1 },
  { id: 'button', counter: 2, group: 'Sensors & switches', name: 'Push button', icon: '🔘', price: 5, blurb: 'Closes a circuit while pressed.', size: 1 },
  { id: 'switch', counter: 2, group: 'Sensors & switches', name: 'On/off switch', icon: '🎚', price: 5, blurb: 'Stays on or off until you flip it.', size: 1 },
  { id: 'motor', counter: 2, group: 'Motion & sound', name: 'Mini motor', icon: '⚙️', price: 15, blurb: 'Spins! Turns fans and wheels.', size: 1 },
  { id: 'servo', counter: 2, group: 'Motion & sound', name: 'Servo arm', icon: '🦾', price: 20, blurb: 'Moves to an exact angle.', size: 1 },
  { id: 'pump', counter: 2, group: 'Motion & sound', name: 'Water pump', icon: '🚰', price: 18, blurb: 'Pushes water along a tube.', size: 1 },
  { id: 'vibrator', counter: 2, group: 'Motion & sound', name: 'Vibration motor', icon: '📳', price: 8, blurb: 'Buzzes silently, like a phone.', size: 1 },
  { id: 'buzzer', counter: 2, group: 'Motion & sound', name: 'Buzzer', icon: '🔔', price: 8, blurb: 'Beeps when current flows.', size: 1 },
  { id: 'speaker', counter: 2, group: 'Motion & sound', name: 'Speaker', icon: '🔊', price: 12, blurb: 'Plays little tunes.', size: 1 },
  { id: 'micro', counter: 2, group: 'Brains', name: 'Micro-controller', icon: '🧠', price: 30, blurb: 'The tiny brain you can program.', size: 1 },
  { id: 'pcb', counter: 2, group: 'Brains', name: 'PCB board', icon: '🟩', price: 18, blurb: 'A printed circuit board with a chip.', size: 1 },
  { id: 'breadboard', counter: 2, group: 'Brains', name: 'Breadboard', icon: '🔲', price: 12, blurb: 'Build circuits with no soldering.', size: 2 },
  { id: 'wire', counter: 2, group: 'Wires & small parts', name: 'Copper wire coil', icon: '🧵', price: 3, blurb: 'Joins parts so electricity can flow.', size: 1 },
  { id: 'resistor', counter: 2, group: 'Wires & small parts', name: 'Resistor pack', icon: '🟫', price: 4, blurb: 'Limits current so LEDs do not burn out.', size: 1 },
  { id: 'tape', counter: 2, group: 'Wires & small parts', name: 'Insulating tape', icon: '🩹', price: 2, blurb: 'Covers bare wire to keep it safe.', size: 1 },
  { id: 'clips', counter: 2, group: 'Wires & small parts', name: 'Crocodile clips', icon: '🖇', price: 3, blurb: 'Grip terminals with no tools.', size: 1 },
  { id: 'screws', counter: 2, group: 'Build materials', name: 'Screws', icon: '🔩', price: 2, blurb: 'Hold your build firmly together.', size: 1 },
  { id: 'sticks', counter: 2, group: 'Build materials', name: 'Wood sticks', icon: '🪵', price: 2, blurb: 'Light frames and supports.', size: 1 },
  { id: 'cardboard', counter: 2, group: 'Build materials', name: 'Cardboard sheet', icon: '📦', price: 1, blurb: 'Great for models and covers.', size: 1 },
  { id: 'wheels', counter: 2, group: 'Build materials', name: 'Wheels', icon: '🛞', price: 6, blurb: 'For anything that needs to roll.', size: 1 },
  { id: 'tube', counter: 2, group: 'Build materials', name: 'Water tube', icon: '🚿', price: 4, blurb: 'Carries water from the pump.', size: 1 },
  { id: 'bucket', counter: 2, group: 'Build materials', name: 'Small bucket', icon: '🪣', price: 4, blurb: 'Holds water or compost.', size: 1 },
  { id: 'glue', counter: 2, group: 'Build materials', name: 'Glue bottle', icon: '🧴', price: 2, blurb: 'Sticks almost anything.', size: 1 },
  { id: 'bottle', counter: 2, group: 'Build materials', name: 'Plastic bottle', icon: '🥤', price: 1, blurb: 'Reuse it instead of throwing it away.', size: 1 },
  { id: 'case', counter: 2, group: 'Build materials', name: 'Project box', icon: '🧰', price: 5, blurb: 'A tidy home for your circuit.', size: 1 },
  { id: 'fanblade', counter: 2, group: 'Build materials', name: 'Fan blades', icon: '🌀', price: 4, blurb: 'Fits on a motor shaft.', size: 1 },
  { id: 'mirror', counter: 2, group: 'Build materials', name: 'Small mirror', icon: '🪞', price: 4, blurb: 'Bounces light where you want it.', size: 1 },
  { id: 'book-code', counter: 3, group: 'Books', name: 'Coding handbook', icon: '📘', price: 12, blurb: 'Loops, ifs and functions made easy.', size: 1 },
  { id: 'book-eco', counter: 3, group: 'Books', name: 'Eco heroes book', icon: '📗', price: 10, blurb: 'Stories of people who saved the planet.', size: 1 },
  { id: 'book-space', counter: 3, group: 'Books', name: 'Space atlas', icon: '📕', price: 14, blurb: 'Planets, stars and rockets.', size: 1 },
  { id: 'book-power', counter: 3, group: 'Books', name: 'Electricity explained', icon: '📙', price: 11, blurb: 'How current, voltage and circuits work.', size: 1 },
  { id: 'book-nature', counter: 3, group: 'Books', name: 'Nature field guide', icon: '📚', price: 11, blurb: 'Birds, bugs and trees to spot.', size: 1 },
  { id: 'book-invent', counter: 3, group: 'Books', name: 'Inventors and ideas', icon: '📖', price: 12, blurb: 'Who made what, and how.', size: 1 },
  { id: 'notebook', counter: 3, group: 'Books', name: 'Sketch notebook', icon: '📓', price: 5, blurb: 'Draw your ideas before you build them.', size: 1 },
  { id: 'telescope', counter: 3, group: 'Toys & science', name: 'Pocket telescope', icon: '🔭', price: 40, blurb: 'See the moon up close.', size: 2 },
  { id: 'microscope', counter: 3, group: 'Toys & science', name: 'Microscope', icon: '🔬', price: 38, blurb: 'Tiny things look enormous.', size: 2 },
  { id: 'robot', counter: 3, group: 'Toys & science', name: 'Toy robot', icon: '🤖', price: 30, blurb: 'Beep boop! A friend for your desk.', size: 2 },
  { id: 'puzzle', counter: 3, group: 'Toys & science', name: 'Puzzle cube', icon: '🧩', price: 9, blurb: 'Twist it until it clicks.', size: 1 },
  { id: 'rocket', counter: 3, group: 'Toys & science', name: 'Model rocket', icon: '🚀', price: 24, blurb: 'Three, two, one!', size: 2 },
  { id: 'kite', counter: 3, group: 'Toys & science', name: 'Kite', icon: '🪁', price: 12, blurb: 'Powered only by the wind.', size: 1 },
  { id: 'yoyo', counter: 3, group: 'Toys & science', name: 'Yo-yo', icon: '🪀', price: 4, blurb: 'Up, down and around.', size: 1 },
  { id: 'dice', counter: 3, group: 'Toys & science', name: 'Dice set', icon: '🎲', price: 3, blurb: 'For games and chance experiments.', size: 1 },
  { id: 'paints', counter: 3, group: 'Toys & science', name: 'Paint set', icon: '🎨', price: 8, blurb: 'Decorate your inventions.', size: 1 },
  { id: 'compass', counter: 3, group: 'Explorer things', name: 'Explorer compass', icon: '🧭', price: 8, blurb: 'Always points north.', size: 1 },
  { id: 'seeds', counter: 3, group: 'Explorer things', name: 'Seed packet', icon: '🌱', price: 4, blurb: 'Grow something green.', size: 1 },
  { id: 'globe', counter: 3, group: 'Explorer things', name: 'Little globe', icon: '🌍', price: 22, blurb: 'The whole world in your hands.', size: 2 },
  { id: 'trophy', counter: 3, group: 'Explorer things', name: 'Mini trophy', icon: '🏆', price: 45, blurb: 'Because you are a champion.', size: 2 },
  { id: 'stickers', counter: 3, group: 'Explorer things', name: 'Sticker pack', icon: '⭐', price: 3, blurb: 'Decorate everything.', size: 1 },
]
export const GOOD_BY_ID: Record<string, Good> = Object.fromEntries(GOODS.map((g) => [g.id, g]))

export const usedSlots = (inv: Record<string, number>) => Object.entries(inv).reduce((a, [id, n]) => a + (GOOD_BY_ID[id]?.size ?? 1) * n, 0)


/** pick owned goods that satisfy a project's needs (one entry per unit), or null if something is missing */
export function pickMaterials(needs: { ids: string[]; qty?: number }[], inv: Record<string, number>): string[] | null {
  const left = { ...inv }
  const out: string[] = []
  for (const n of needs) {
    for (let k = 0; k < (n.qty ?? 1); k++) {
      const id = n.ids.find((i) => (left[i] ?? 0) > 0)
      if (!id) return null
      left[id]--
      out.push(id)
    }
  }
  return out
}

/* ------------------------------------------------------------------ */
/* What you can DO with the things from counter 3                      */
/* ------------------------------------------------------------------ */

/** a fresh, kid-friendly fact each time you read */
export const READ_FACTS: Record<string, string[]> = {
  'book-code': [
    'A loop repeats an instruction, so you write it once instead of ten times.',
    'An "if" lets a program choose: IF it is dark THEN switch the light on.',
    'A bug is a mistake in code. Finding and fixing bugs is called debugging!',
    'A function is a little recipe you can use again and again.',
  ],
  'book-eco': [
    'Wangari Maathai started a movement that planted over 50 million trees.',
    'A single recycled glass bottle saves enough energy to run a light bulb for 4 hours.',
    'Greta Thunberg began by sitting outside her school with a sign, all by herself.',
    'Bees help grow about one third of the food we eat. Plant flowers for them!',
  ],
  'book-space': [
    'One day on Venus is longer than one year on Venus.',
    'Light from the Sun takes about 8 minutes to reach Earth.',
    'Jupiter is so big that all the other planets would fit inside it.',
    'There are more stars in the universe than grains of sand on all of Earth\'s beaches.',
  ],
  notebook: [
    'Great inventors sketch first: draw three versions of your idea, then pick the best.',
    'Write down one thing you learned today. Tomorrow you will be glad you did.',
    'A good design solves one problem really well. What problem will you solve?',
  ],
}

/** things you can read */
Object.assign(READ_FACTS, {
  'book-power': [
    'Current is the flow of electric charge round a complete loop.',
    'Voltage is the push that makes current flow. A resistor holds the flow back.',
    'In a series circuit there is one path. In parallel there are several.',
    'A short circuit is a path with nothing to slow the current. It can get dangerously hot.',
  ],
  'book-nature': [
    'Trees take in carbon dioxide and give out oxygen.',
    'Earthworms mix and feed the soil as they tunnel.',
    'A ladybird can eat dozens of aphids in a single day.',
  ],
  'book-invent': [
    'Many inventions come from fixing a small everyday annoyance.',
    'Test, change one thing, then test again. That is how engineers improve ideas.',
    'The first computer "bug" report had a real moth taped into the notebook.',
  ],
})

export const READABLE = new Set(Object.keys(READ_FACTS))
/** things that can be worn / floated beside your character for everyone to see */
export const SHOW_OFF = new Set(['trophy', 'robot', 'globe', 'stickers', 'puzzle', 'telescope', 'notebook'])
/** counter-3 things you can give to a nearby player */
export const GIFTABLE = (id: string) => GOOD_BY_ID[id]?.counter === 3
