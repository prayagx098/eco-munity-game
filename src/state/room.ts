/**
 * Which room this is: everyone joins the default room, unless the web address names another one (?room=…).
 * Everybody in a room shares the town, chat and eco jobs; each player's story missions are their own.
 */
import { create } from 'zustand'

export const DEFAULT_ROOM = 'default'

/** room names as the server accepts them: lower-case letters, numbers, dash and underscore */
const cleanRoom = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32)

export const ROOM = (typeof window === 'undefined' ? '' : cleanRoom(new URLSearchParams(window.location.search).get('room') ?? '')) || DEFAULT_ROOM

/** ready once we have found out who is already in the room, so stepping in never resets their town */
export const useRoom = create<{ ready: boolean }>()(() => ({ ready: false }))
