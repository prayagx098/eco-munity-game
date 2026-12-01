/** the same, for development builds */
import { Fragment, jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime'
import { withIcons } from './swap'

export { Fragment }
export const jsxDEV: typeof reactJsxDEV = (type, props, key, isStatic, source, self) => reactJsxDEV(type, withIcons(type, props), key, isStatic, source, self)
