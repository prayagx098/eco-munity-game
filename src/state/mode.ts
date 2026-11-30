/**
 * The two ways to play.
 *  - Campaign: one player, the story, and no network at all, so nobody else can appear.
 *  - Multiplayer: a room shared with other players (chat, voice, gifts, team jobs). The mystery places can be
 *    explored, but their machines do not work.
 * The choice lasts until the page is reloaded; "Main menu" reloads, so nothing leaks from one mode into the other.
 * This file has no imports, so any part of the game can read it.
 */
import { create } from 'zustand'

export type GameMode = 'campaign' | 'multiplayer'

/** the open room that anyone can join without a code */
export const PUBLIC_ROOM = 'default'
export const ROOM_CODE_LENGTH = 6

interface ModeState {
  mode: GameMode | null
  room: string
  /** multiplayer has found out who is already in the room, so the player can step in */
  netReady: boolean
  playCampaign: () => void
  playMultiplayer: (room: string) => void
}

/** room names as the server accepts them: lower-case letters, numbers, dash and underscore */
export const cleanRoom = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32)

/** a new private room code, leaving out letters and numbers that are easy to mix up */
export function newRoomCode() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'
  const picks = crypto.getRandomValues(new Uint32Array(ROOM_CODE_LENGTH))
  return Array.from(picks, (n) => letters[n % letters.length]).join('')
}

/** a room from an invite link (?room=…) */
export const invitedRoom = () => (typeof window === 'undefined' ? '' : cleanRoom(new URLSearchParams(window.location.search).get('room') ?? ''))

export const roomName = (room: string) => (room === PUBLIC_ROOM ? 'Town Square' : room.toUpperCase())

export const useMode = create<ModeState>()((set, get) => ({
  mode: null,
  room: PUBLIC_ROOM,
  netReady: false,
  playCampaign: () => {
    if (!get().mode) set({ mode: 'campaign', netReady: true })
  },
  playMultiplayer: (room) => {
    if (!get().mode) set({ mode: 'multiplayer', room: cleanRoom(room) || PUBLIC_ROOM })
  },
}))

export const isCampaign = () => useMode.getState().mode === 'campaign'
export const isMultiplayer = () => useMode.getState().mode === 'multiplayer'

export function backToMenu() {
  window.location.reload()
}
