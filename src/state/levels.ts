/**
 * THE LOST CHRONICLES OF THORNE: SECRETS OF THE SUNKEN SANCTUARY
 *
 * The sixteen levels of the story, in three acts. Decades ago the explorer Professor Arthur Thorne disappeared
 * while seeking the Sunken Sanctuary of the Ancients, who lived by the heat of the earth, the light of the sun
 * and the flow of water. A teacher can change any line here; puzzle riddles are in puzzleData.ts.
 */
import type { Stats } from './gameStore'
import type { PuzzleKey } from './storySites'
import type { GuideId } from './world'

export interface Line {
  who: string
  text: string
}

/** a torn journal page lying in the world */
export interface Page {
  x: number
  z: number
  text: string
}

export type Obj = { id: string; text: string; where?: string } & (
  | { kind: 'stat'; stat: keyof Stats; n: number }
  | { kind: 'reach'; x: number; z: number; r: number }
  | { kind: 'pages'; pages: Page[] }
  | { kind: 'puzzle'; puzzle: PuzzleKey }
)

export interface Chapter {
  id: string
  act: 1 | 2 | 3
  title: string
  emoji: string
  relic: { name: string; emoji: string; color: string }
  /** this level begins face to face at the Archaeology Centre with these people (otherwise they phone) */
  meet?: GuideId[]
  intro: Line[]
  objectives: Obj[]
  outro: Line[]
  fact: string
  reward: number
}

export const ACTS: Record<Chapter['act'], string> = { 1: 'Act I · The Trail in Town', 2: 'Act II · The Ancient Valley', 3: 'Act III · The Sunken Sanctuary' }

/** after the last level the story ends back where it began */
export const EPILOGUE: Line[] = [
  { who: 'kabir', text: "I heard it from here, {name}. The old well behind the Centre began to fill just as you turned the last ring." },
  { who: 'vance', text: "I wrote to the address on the back of his page. I told him who woke the Sanctuary... and that E got his message." },
  { who: 'kabir', text: "Seven weeks of rumours made him a thief. Sixteen discoveries have given him back his name. Look at those cases: every one is full." },
  { who: 'vance', text: "You are this Centre's first Master Explorer. The journal is yours to keep, and the valley is yours to help look after." },
]

/** what Nila says, if you reach the thing she found before you reach the archaeologists */
export const FINDER: Line[] = [
  { who: 'nila', text: "Oh! A visitor, all the way out here. I'm Nila. I look after the old grounds." },
  { who: 'nila', text: "I was clearing brambles off the Old School Library floor when my rake caught on this hatch. There's a desk under it, locked with five letter drums." },
  { who: 'nila', text: "Two letters are carved on the lid: A.T. I've no idea who that is, but the archaeologists will know." },
  { who: 'nila', text: "Will you take the news to Dr. Vance and Mr. Kabir at the Archaeology Centre, {name}? I'll stay here and keep watch." },
]

/** what you hear if you go to the Archaeology Centre first. The first level's talk follows straight on */
export const PROLOGUE: Line[] = [
  { who: 'vance', text: "{name}? Good timing. I'm Dr. Evelyn Vance, and this is Mr. Kabir." },
  { who: 'vance', text: "Nila, who looks after the old grounds, has just found a locked desk under the floor of the Old School Library. Two letters are carved on the lid: A.T." },
]

export const CHAPTERS: Chapter[] = [
  {
    id: 'a01_cipher',
    act: 1,
    title: "The Scholar's Secret",
    emoji: '📓',
    relic: { name: "Thorne's Field Journal", emoji: '📓', color: '#d97706' },
    meet: ['kabir', 'vance'],
    intro: [
      { who: 'vance', text: "Nila's hatch? You did right to come, {name}. Welcome to the Archaeology Centre. Those empty glass cases are waiting for whatever we find." },
      { who: 'kabir', text: "I am Kabir. I look after the archive. Thirty years ago I was field assistant to Arthur Thorne, the explorer who vanished looking for the Sunken Sanctuary." },
      { who: 'vance', text: "People said he ran off with its treasure. I don't believe it. If that desk is his, it may show what really happened." },
      { who: 'kabir', text: "The week he left, he handed me one postcard: 'Where young scholars read, look beneath your feet.' I searched the new school for years. I never thought of the old library." },
      { who: 'kabir', text: "He tore the lock's instructions into three pages and sealed each in a brass tube, so no weather could spoil them. Then he hid the tubes around town." },
      { who: 'vance', text: "Investigate it with us. Find the tubes, then open that desk. Clear litter as you go, and come to us whenever you are stuck: Kabir remembers more than he admits." },
    ],
    objectives: [
      { id: "sort", kind: "stat", stat: "sorted", n: 4, text: "Clear litter while you search: sort 4 pieces", where: "Town Plaza and the paths around it" },
      { id: "pages", kind: "pages", text: "Find the 3 torn pages", where: "Around the middle of town", pages: [
          { x: -8, z: 2.5, text: "My lock hides what the Ancients loved most of all. It is five letters long." },
          { x: 9, z: -9, text: "I never write a secret plainly. In my Explorer's Code, every letter has stepped ONE place forward in the alphabet." },
          { x: -3, z: 17, text: "The coded word, so I do not forget it: S J W F S." },
        ] },
      { id: "desk", kind: "puzzle", puzzle: "desk", text: "Open the cipher lock", where: "Old School Library, north-west corner" },
    ],
    outro: [
      { who: 'narrator', text: "The drums click into a line: R, I, V, E, R. Inside the desk lies a leather journal, and half its pages are missing." },
      { who: 'thorne', text: "If you can read my code, you can read the rest. The Ancients did not fight nature. They listened to it. Begin on the hill where four guardians watch the sun." },
      { who: 'vance', text: "His Field Journal. I have waited so long to hold this, {name}... He means Sunwatch Hill." },
    ],
    fact: "Codes hide a message by changing each letter by a rule. Explorers, scientists and computers all use them.",
    reward: 60,
  },
  {
    id: 'a02_meridian',
    act: 1,
    title: "The Sun-Dagger Meridian",
    emoji: '☀️',
    relic: { name: "The Meridian Sun-Disc", emoji: '☀️', color: '#eab308' },
    intro: [
      { who: 'thorne', text: "Eagle, Turtle, Fox and Owl keep the great sundial. Each has its own way of looking at the sky." },
      { who: 'vance', text: "Sunwatch Hill, in the far north-east corner. Nobody has been up there in years. Farmer Joy knows the old path, but her crops are wilting, so help her first. His notes about each guardian are scattered too." },
    ],
    objectives: [
      { id: "water", kind: "stat", stat: "watered", n: 2, text: "Help Farmer Joy: water 2 crops, and Joy will show you the old path", where: "Community Garden" },
      { id: "pages", kind: "pages", text: "Find Thorne's 3 notes on the guardians", where: "Garden, park and Maple Street", pages: [
          { x: 18, z: 13.5, text: "The Eagle eats breakfast facing the new sun. The Owl starts work as that sun goes to bed, and looks straight at it." },
          { x: 8, z: -33, text: "At noon in our part of the world the sun stands in the south. The Turtle always follows its own noon shadow." },
          { x: -30, z: 8, text: "The Fox trusts nobody, least of all the Turtle. They stand back to back." },
        ] },
      { id: "meridian", kind: "puzzle", puzzle: "meridian", text: "Turn the guardians and lock the meridian", where: "Sunwatch Hill, north-east corner" },
    ],
    outro: [
      { who: 'narrator', text: "A blade of sunlight crosses the dial. The centre of the sundial splits open, and the Sun-Disc rises." },
      { who: 'thorne', text: "The disc points back into the deep pines. There the Sentinel keeps my Astrolabe. Do not take from it. Earn it." },
      { who: 'vance', text: "A sun-dagger. They told the seasons with nothing but light and shadow." },
    ],
    fact: "At noon the sun is highest and shadows are shortest. In the northern part of the world those shadows point north.",
    reward: 70,
  },
  {
    id: 'a03_sentinel',
    act: 1,
    title: "The Sentinel of the Pines",
    emoji: '🌲',
    relic: { name: "The Jade Astrolabe", emoji: '🧭', color: '#10b981' },
    intro: [
      { who: 'sam', text: "That stone has seven carved roots around it, {name}, and they grip the chest tighter every dry year." },
      { who: 'sam', text: "The soil is washing away. Give the forest something to hold, and then see what the stones ask." },
    ],
    objectives: [
      { id: "trees", kind: "stat", stat: "trees", n: 3, text: "Plant 3 saplings to hold the soil", where: "Pine Forest" },
      { id: "pages", kind: "pages", text: "Find Thorne's 2 forest notes", where: "Pine Forest", pages: [
          { x: 60, z: -60, text: "A fallen tree is not the end. Somebody must eat it first, and they wear caps." },
          { x: 80, z: -66, text: "What the eaters leave behind is the bed the next sleeper lies in. But begin with the sleeper, not the bed." },
        ] },
      { id: "sentinel", kind: "puzzle", puzzle: "sentinel", text: "Light the seven root stones in order", where: "The Sentinel Stone, Pine Forest" },
    ],
    outro: [
      { who: 'narrator', text: "One by one the roots slide away. In the hollow stone rests a ring of jade and brass: the Astrolabe." },
      { who: 'thorne', text: "The Astrolabe reads water the way sailors read stars. It says the old waterworks still sleeps beyond Butterfly Meadow." },
      { who: 'sam', text: "Thirty years that thing held on. It let go for someone who planted first." },
    ],
    fact: "In a forest nothing is wasted: fungi and tiny creatures turn dead wood back into soil that feeds new seeds.",
    reward: 80,
  },
  {
    id: 'a04_sluice',
    act: 1,
    title: "The Submerged Sluice",
    emoji: '🗝️',
    relic: { name: "The Sunken Aqueduct Key", emoji: '🗝️', color: '#06b6d4' },
    intro: [
      { who: 'thorne', text: "My water table is a small copy of the whole aqueduct. Mend the small one and the great sluice will follow." },
      { who: 'ada', text: "First the real water, {name}. Those old works still feed the duck pond. Rubbish is jamming the pond's end, and a leaking tap is stealing the pressure." },
    ],
    objectives: [
      { id: "pond", kind: "stat", stat: "pondCleaned", n: 3, text: "Fish 3 pieces of rubbish out of the pond", where: "Duck Pond Park" },
      { id: "tap", kind: "stat", stat: "tapsFixed", n: 1, text: "Fix 1 leaking tap", where: "Around town" },
      { id: "sluice", kind: "puzzle", puzzle: "sluice", text: "Rebuild the channel on the water table", where: "The Old Waterworks, far south-east" },
    ],
    outro: [
      { who: 'narrator', text: "Water pours through the stone channel for the first time in decades, and washes a bronze key out of its hiding place." },
      { who: 'thorne', text: "With running water, take the Key to the sea at Sunset Beach. My map is not written in ink." },
      { who: 'ada', text: "No pump, no engine, no fuel. Just a slope and a very clever design." },
    ],
    fact: "Gravity-fed aqueducts carried fresh water to ancient cities without pumps or fuel.",
    reward: 90,
  },
  {
    id: 'a05_seacave',
    act: 1,
    title: "The Sea-Cave Catacombs",
    emoji: '🪨',
    relic: { name: "The Canyon Glyph Tablet", emoji: '🪨', color: '#f97316' },
    intro: [
      { who: 'thorne', text: "In the sea cave at Sunset Beach my glyphs sleep in the dark. Wake them with sunlight, never with fire." },
      { who: 'lee', text: "A cave on my beach with bronze mirrors out front? I thought they were junk! Ride over, no engine smoke by the sea." },
    ],
    objectives: [
      { id: "ride", kind: "stat", stat: "rode", n: 1, text: "Ride a bike, scooter or skateboard", where: "Any purple vehicle stand" },
      { id: "pages", kind: "pages", text: "Find Thorne's 2 beach notes", where: "Sunset Beach", pages: [
          { x: 50, z: -17, text: "The crystals do not stop the light. A wise ray visits one and travels on to the next." },
          { x: 52, z: 12, text: "Not every mirror on the sand is mine. Some are there to waste your time." },
        ] },
      { id: "mirror", kind: "puzzle", puzzle: "mirror", text: "Wake both sleeping stones", where: "Sea cave, south end of Sunset Beach" },
    ],
    outro: [
      { who: 'narrator', text: "Both stones blaze. Glyphs race across the cave wall, and a carved tablet slides out of the rock." },
      { who: 'vance', text: "The Glyph Tablet. It shows a path through Whispering Woods... and a warning about the singing." },
      { who: 'lee', text: "All that from sunshine and a few mirrors. Not one battery." },
    ],
    fact: "Mirrors and light tubes can carry daylight into dark rooms, so lamps can stay switched off during the day.",
    reward: 100,
  },
  {
    id: 'a06_singing',
    act: 1,
    title: "The Singing Stones",
    emoji: '🎶',
    relic: { name: "The Singer's Lens", emoji: '🔍', color: '#38bdf8' },
    intro: [
      { who: 'vance', text: "The woodcutters call them the Singing Stones. They will not let anyone near the canyon who cannot listen." },
      { who: 'thorne', text: "The Ancients had no loudspeakers and no hurry. They remembered by song." },
    ],
    objectives: [
      { id: "turned", kind: "stat", stat: "turned", n: 2, text: "Turn 2 compost heaps: Ranger Sam needs compost to mend the woodland paths", where: "Recycling Center, Garden or School" },
      { id: "pages", kind: "pages", text: "Find Thorne's 2 woodland notes", where: "Whispering Woods", pages: [
          { x: -52, z: 66, text: "The stones judge only your memory. A mistake costs nothing but the song, which begins again." },
          { x: -86, z: 60, text: "My own trick: I name each colour aloud as it shines." },
        ] },
      { id: "singing", kind: "puzzle", puzzle: "singing", text: "Sing back all three songs", where: "A deep clearing in the west of Whispering Woods" },
    ],
    outro: [
      { who: 'narrator', text: "The last note hangs in the air. Moss peels back from a lens of clear crystal." },
      { who: 'thorne', text: "Act one is behind you. Look through the lens at the canyon wall. The road you cannot see is the road I took." },
      { who: 'vance', text: "The valley. It is real. {name}... pack well. Nobody has crossed that gorge in thirty years." },
    ],
    fact: "Before writing, people passed knowledge on through songs and stories, which are easier to remember than lists.",
    reward: 110,
  },
  {
    id: 'a07_gate',
    act: 2,
    title: "The Great Canyon Pass",
    emoji: '⛰️',
    relic: { name: "The Bridge Warden Ring", emoji: '💍', color: '#f59e0b' },
    meet: ['kabir', 'vance'],
    intro: [
      { who: 'kabir', text: "Hold that lens to the map. There. The Great Canyon Pass, exactly where my memory refused to put it." },
      { who: 'kabir', text: "I walked as far as the gate with him. The bridge was drawn up. He asked me to turn back, and I did. I have regretted it ever since." },
      { who: 'vance', text: "The Monolith takes the tablet, but his notes say the bridge answers only to fire. All nine braziers, burning as one." },
      { who: 'kabir', text: "Take this warden's note about saving oil: switch off the lights nobody is using in town before you go. And {name}, this time somebody should go all the way." },
    ],
    objectives: [
      { id: "lights", kind: "stat", stat: "lightsOff", n: 2, text: "Switch off 2 wasted lights to save power", where: "Maple Street" },
      { id: "canyon", kind: "reach", x: 0, z: 78, r: 7, text: "Journey south to the Great Canyon Pass", where: "Past Whispering Woods" },
      { id: "pages", kind: "pages", text: "Find the gatekeeper's note", where: "Near the Canyon Pass", pages: [
          { x: -14, z: 68, text: "Fire is a gossip. Touch one brazier and the ones beside it change their minds. Touching the same one twice only undoes your work." },
        ] },
      { id: "gate", kind: "puzzle", puzzle: "gate", text: "Light all nine braziers together", where: "East of the Canyon Gate Monolith" },
    ],
    outro: [
      { who: 'narrator', text: "Nine flames stand tall. Stone chains groan, and the ancient arch bridge swings down across the gorge." },
      { who: 'vance', text: "It is down. It is actually down. I'll set up the radio and follow you across." },
      { who: 'thorne', text: "Welcome to the Ancient Valley. Walk gently. Everything here was built to last, and almost none of it did." },
    ],
    fact: "Saving energy matters: electricity you do not waste is electricity that never needs to be made.",
    reward: 120,
  },
  {
    id: 'a08_towers',
    act: 2,
    title: "The Tower of the Builders",
    emoji: '🗼',
    relic: { name: "The Builder's Seal", emoji: '🔶', color: '#fb923c' },
    intro: [
      { who: 'narrator', text: "The valley is green and silent. Trees as old as stories grow through broken arches." },
      { who: 'thorne', text: "West lies the builders' court. They raised every tower stone by stone, and so must you." },
    ],
    objectives: [
      { id: "court", kind: "reach", x: -62, z: 110, r: 9, text: "Find the Builders' Court", where: "West side of the valley" },
      { id: "pages", kind: "pages", text: "Find the builders' 2 tablets", where: "In the western ruins", pages: [
          { x: -39, z: 103, text: "Law of the builders: move one stone at a time, and set no stone upon a smaller one." },
          { x: -88, z: 135, text: "An apprentice who wishes to move four stones must first learn to move three. Three first learns two." },
        ] },
      { id: "towers", kind: "puzzle", puzzle: "towers", text: "Move the Sun Tower to the far plinth", where: "The Builders' Court" },
    ],
    outro: [
      { who: 'narrator', text: "The tower stands whole on the far plinth. A golden seal drops from a hollow in its base." },
      { who: 'thorne', text: "The builders left their seal for whoever has patience. I took nine days over that tower." },
      { who: 'vance', text: "Nine days! Don't tell anyone how long you took." },
    ],
    fact: "Big problems get easier when you break them into smaller copies of the same problem.",
    reward: 130,
  },
  {
    id: 'a09_gardens',
    act: 2,
    title: "The Hanging Gardens",
    emoji: '🏺',
    relic: { name: "The Seed Jar", emoji: '🫙', color: '#84cc16' },
    intro: [
      { who: 'thorne', text: "Two gardens once shared one urn of water. When the sharing stopped being fair, the quarrels began." },
      { who: 'joy', text: "Radio check! If you're learning to share water, {name}, practise on my crops first." },
    ],
    objectives: [
      { id: "water", kind: "stat", stat: "watered", n: 2, text: "Practise careful watering: 2 crops", where: "Community Garden" },
      { id: "pages", kind: "pages", text: "Find the gardener's 2 notes", where: "In the eastern ruins", pages: [
          { x: 21, z: 101, text: "We had no marked jars. We knew only what each urn holds when full: eight, five and three." },
          { x: 57, z: 99, text: "Pour until one urn is empty or the other is full. Stop there, and you know exactly what you have." },
        ] },
      { id: "jars", kind: "puzzle", puzzle: "jars", text: "Give each garden exactly four measures", where: "The Hanging Gardens" },
    ],
    outro: [
      { who: 'narrator', text: "Four measures run to each side. The dry roots drink, and a sealed jar of ancient seeds pushes up from the soil." },
      { who: 'thorne', text: "These seeds are older than the town. Keep them dry. You will know when to open the jar." },
      { who: 'joy', text: "Seeds that old? I would give my best hat to see them sprout." },
    ],
    fact: "Seed banks store seeds from many plants so that they can be grown again if they are ever lost.",
    reward: 140,
  },
  {
    id: 'a10_mural',
    act: 2,
    title: "The Broken Mural",
    emoji: '🧩',
    relic: { name: "The Map of the Valley", emoji: '🗺️', color: '#a3a3a3' },
    intro: [
      { who: 'vance', text: "There's a painted wall east of the gardens, {name}. It slid apart in an earthquake. I think it shows what happened to these people." },
      { who: 'thorne', text: "I put this picture back together once. I wish I had liked what it told me." },
    ],
    objectives: [
      { id: "hall", kind: "reach", x: 68, z: 116, r: 9, text: "Find the Mural Hall", where: "Far east of the valley" },
      { id: "pages", kind: "pages", text: "Find the painter's 2 fragments", where: "Around the Mural Hall", pages: [
          { x: 91, z: 107, text: "The sun rises over the middle of the valley, and the river runs out along the bottom." },
          { x: 53, z: 142, text: "The last scene I painted, I painted in anger: too many wheels drawing from one spring." },
        ] },
      { id: "mural", kind: "puzzle", puzzle: "mural", text: "Restore the picture", where: "The Mural Hall" },
    ],
    outro: [
      { who: 'narrator', text: "The picture is whole: a green valley, a bright spring, and then row upon row of wheels drinking it dry." },
      { who: 'thorne', text: "No storm drove the Ancients away. They took water faster than the spring could fill. Clever people, who forgot to stop." },
      { who: 'vance', text: "Not a monster, not a curse. Just... too much. We have to tell people this part too." },
    ],
    fact: "Groundwater refills slowly. If people take it faster than rain puts it back, wells and springs run dry.",
    reward: 150,
  },
  {
    id: 'a11_gears',
    act: 2,
    title: "The Hall of Gears",
    emoji: '⚙️',
    relic: { name: "The Core Keystone", emoji: '💎', color: '#8b5cf6' },
    intro: [
      { who: 'thorne', text: "The Keystone sits above the great beam. It was built so that strength alone would never win it." },
      { who: 'vance', text: "A giant balance. The gears behind it will only turn if it sits perfectly level." },
    ],
    objectives: [
      { id: "pages", kind: "pages", text: "Find the engineer's 2 notes", where: "Around the Hall of Gears", pages: [
          { x: -50, z: 141, text: "A light stone far out can hold down a heavy stone close in." },
          { x: -13, z: 102, text: "Multiply each stone's weight by its steps from the middle. When both sides' totals match, the beam rests." },
        ] },
      { id: "gears", kind: "puzzle", puzzle: "gears", text: "Balance the great beam", where: "The Hall of Gears" },
    ],
    outro: [
      { who: 'narrator', text: "The beam settles level. Gear bites into gear, and the Core Keystone rises into the light." },
      { who: 'thorne', text: "I carried the Keystone as far as the Solarium. The core did not wake. I had skipped the three sleepers in the deep valley." },
      { who: 'vance', text: "The deep valley. {name}, that's the last part of his map. And the radio is getting faint, so I'm coming to join you." },
    ],
    fact: "A lever trades distance for force: the further from the middle you push, the stronger your push becomes.",
    reward: 160,
  },
  {
    id: 'a12_echo',
    act: 3,
    title: "The Grove of Six Bells",
    emoji: '🔔',
    relic: { name: "The Echo Shell", emoji: '🐚', color: '#f472b6' },
    intro: [
      { who: 'vance', text: "These bells have animals carved on them. Look at the dates... one of these carvings is new. Thirty years new." },
      { who: 'thorne', text: "The grove rings in the order the animals woke on the morning I first came. I hid that morning in a riddle." },
    ],
    objectives: [
      { id: "pages", kind: "pages", text: "Find the 3 grove carvings", where: "The far south-west of the valley", pages: [
          { x: -92, z: 170, text: "The one who stores sunshine as sweetness was busy before anyone else opened an eye." },
          { x: -60, z: 205, text: "Antlers are heavy. Their owner is always last to rise." },
          { x: -95, z: 207, text: "The otter floats on its back with a stone on its belly. The heron stands still and waits for it to finish." },
        ] },
      { id: "echo", kind: "puzzle", puzzle: "echo", text: "Ring the six bells in order", where: "The Echo Grove" },
    ],
    outro: [
      { who: 'narrator', text: "The grove rings like one great bell. From the oldest branch drops a spiral shell, and wrapped round it, a child's hair ribbon." },
      { who: 'vance', text: "...That is mine." },
      { who: 'vance', text: "I was eight. I tied it to his pack the morning he left. {name}, I should have told you. Arthur Thorne is my father." },
    ],
    fact: "A healthy habitat is full of sounds. Scientists record them to learn which animals live there.",
    reward: 170,
  },
  {
    id: 'a13_stars',
    act: 3,
    title: "The Star Observatory",
    emoji: '🔭',
    relic: { name: "The Star Chart", emoji: '🌌', color: '#6366f1' },
    intro: [
      { who: 'vance', text: "Vance was my mother's name. If I'd gone looking as Thorne's daughter, people would only have said I was cleaning up after a thief." },
      { who: 'vance', text: "His observatory is just ahead. He set the rings to the morning he left. If anything tells us what he meant to do, it's this." },
      { who: 'thorne', text: "For E: when you are old enough to set my sky, you will be old enough to know why I went." },
    ],
    objectives: [
      { id: "pages", kind: "pages", text: "Find the 3 star pages", where: "Around the observatory", pages: [
          { x: -21, z: 204, text: "The great ring greets the sunrise." },
          { x: -58, z: 171, text: "The middle ring turns its back on the great one." },
          { x: -20, z: 156, text: "The little ring stands a quarter turn onward from the middle, travelling the way a clock does." },
        ] },
      { id: "stars", kind: "puzzle", puzzle: "stars", text: "Set the sky to the morning he left", where: "The Star Observatory" },
    ],
    outro: [
      { who: 'narrator', text: "The rings lock. A beam of starlight points across the valley to the broken aqueduct." },
      { who: 'thorne', text: "E, a company meant to pipe the spring away. I came to wake the Sanctuary and prove this water was already cared for. I thought it would take a week." },
      { who: 'vance', text: "A week. He thought he'd be home in a week." },
    ],
    fact: "People used the stars to find directions and to know when seasons would change.",
    reward: 180,
  },
  {
    id: 'a14_aqueduct',
    act: 3,
    title: "The Forked Aqueduct",
    emoji: '💧',
    relic: { name: "The Twin Springs Charm", emoji: '🔱', color: '#0ea5e9' },
    intro: [
      { who: 'thorne', text: "I opened the great channel to one village first, meaning to mend the other later. The wall burst. That mistake cost me years." },
      { who: 'ada', text: "Radio's back! Keep our end healthy while you work on yours, {name}." },
    ],
    objectives: [
      { id: "pond", kind: "stat", stat: "pondCleaned", n: 2, text: "Keep the pond intake clear: 2 pieces", where: "Duck Pond Park" },
      { id: "tap", kind: "stat", stat: "tapsFixed", n: 2, text: "Stop 2 leaks in town", where: "Around town" },
      { id: "pages", kind: "pages", text: "Find the repair note", where: "Near the old aqueduct", pages: [
          { x: 23, z: 208, text: "Two roads from one spring. Build both at once, or neither. Somewhere the water must part: look for three-way stones." },
        ] },
      { id: "aqueduct", kind: "puzzle", puzzle: "aqueduct", text: "Mend both roads of the aqueduct", where: "South-east of the Sanctuary" },
    ],
    outro: [
      { who: 'narrator', text: "Water leaps down both channels at once. All across the valley, dry basins begin to fill." },
      { who: 'thorne', text: "I could not mend it alone. I walked out to find help, and by then my name was a thief's name." },
      { who: 'vance', text: "He tried to come back. Nobody would listen to him." },
    ],
    fact: "Fair water sharing means planning for everyone who depends on it, including plants and wildlife.",
    reward: 190,
  },
  {
    id: 'a15_crystal',
    act: 3,
    title: "The Crystal Cavern",
    emoji: '💠',
    relic: { name: "The Prism Heart", emoji: '🔷', color: '#22d3ee' },
    intro: [
      { who: 'thorne', text: "The last sleeper lies among the crystals. It wants one ray, shared three ways." },
      { who: 'vance', text: "If this opens, the road to the Solarium opens with it. I can't stop shaking. Go on." },
    ],
    objectives: [
      { id: "pages", kind: "pages", text: "Find the 2 cavern notes", where: "Around the crystal cavern", pages: [
          { x: 92, z: 170, text: "The first road of the light is upward." },
          { x: 60, z: 206, text: "The last crystal sleeps on the lowest row, and the light must reach it walking backwards." },
        ] },
      { id: "crystal", kind: "puzzle", puzzle: "crystal", text: "Lead one ray past all three crystals", where: "South-east corner of the valley" },
    ],
    outro: [
      { who: 'narrator', text: "Three crystals sing with light. A path of glowing stones runs straight to the heart of the Sanctuary." },
      { who: 'vance', text: "That's all three sleepers. Whatever happens in there, {name}... thank you for coming this far with me." },
    ],
    fact: "Sunlight is the biggest source of energy on Earth. More arrives in an hour than people use in a very long time.",
    reward: 200,
  },
  {
    id: 'a16_solarium',
    act: 3,
    title: "Awakening the Sunken Sanctuary",
    emoji: '✨',
    relic: { name: "The Solarium Core", emoji: '✨', color: '#ec4899' },
    intro: [
      { who: 'thorne', text: "Heat from below, light from above, water between. Bring each ring its own power, and place the Keystone." },
      { who: 'vance', text: "The grand courtyard. Gather his last pages first. I want to hear all of it." },
    ],
    objectives: [
      { id: "pages", kind: "pages", text: "Find Thorne's last 3 pages", where: "Far corners of the valley", pages: [
          { x: -93, z: 100, text: "Brass remembers what shines above." },
          { x: 92, z: 212, text: "Jade remembers what runs between the stones." },
          { x: 0, z: 203, text: "Copper remembers what burns below, day and night, whatever the weather." },
        ] },
      { id: "court", kind: "reach", x: 0, z: 166, r: 6, text: "Enter the Sanctuary courtyard", where: "Heart of the Ancient Valley" },
      { id: "solarium", kind: "puzzle", puzzle: "solarium", text: "Align the three rings and wake the Sanctuary", where: "Centre of the courtyard" },
    ],
    outro: [
      { who: 'narrator', text: "The Keystone locks home. The great rings spin, geysers leap from the stone, and clean light rolls across the whole valley." },
      { who: 'narrator', text: "Behind a loose stone waits one last page. The ink is only a year old." },
      { who: 'thorne', text: "If the rings are turning, someone did what I could not do alone. I stayed for years and mended what I could. Then I walked on to the next dry valley, where they still listen to me." },
      { who: 'thorne', text: "Do not guard this like treasure. Open it. Teach it. And if you ever meet a girl named E, tell her I never stopped meaning to come home." },
      { who: 'vance', text: "There's an address on the back. {name}... he's alive. I'm going to write to him tonight." },
      { who: 'vance', text: "But first the whole town is going to hear how this was done, starting with who did it." },
    ],
    fact: "Geothermal power uses heat from inside the Earth. It works day and night, in any weather, with very little pollution.",
    reward: 400,
  },
]
