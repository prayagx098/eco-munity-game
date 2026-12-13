import { create } from 'zustand'

/** Which small popups are open (tasks). Kept apart from the game state. */
export const useUI = create<{ tasksOpen: boolean; setTasks: (o?: boolean) => void }>((set) => ({
  tasksOpen: false,
  setTasks: (o) => set((s) => ({ tasksOpen: o ?? !s.tasksOpen })),
}))
