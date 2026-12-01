/** Lets the game ask the story who is at the Archaeology Centre without importing it (which would be circular) */
export const guideGate: { present: (id: 'vance' | 'kabir' | 'nila') => boolean } = { present: () => true }
