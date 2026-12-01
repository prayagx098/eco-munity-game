/** React's own JSX runtime, with the game's icons swapped into the text (set up in vite.config.ts) */
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime'
import { withIcons } from './swap'

export { Fragment }
export type { JSX } from 'react/jsx-runtime'
export const jsx: typeof reactJsx = (type, props, key) => reactJsx(type, withIcons(type, props), key)
export const jsxs: typeof reactJsxs = (type, props, key) => reactJsxs(type, withIcons(type, props), key)
