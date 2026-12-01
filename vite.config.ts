import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * The JSX runtime is part of the game's own source, so the dev server must not keep a pre-packed copy of it (edits to
 * the icons would be ignored). The React plugin asks for one, so that request is taken out again here.
 */
function sourceRuntime(): Plugin {
  const mine = (id: string) => id.startsWith('eco-jsx')
  return {
    name: 'eco-source-runtime',
    configResolved(config) {
      for (const deps of [config.optimizeDeps, ...Object.values(config.environments).map((e) => e.optimizeDeps)])
        if (deps?.include) deps.include = deps.include.filter((id) => !mine(id))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  // the game's own pages are built with a JSX runtime that swaps its custom icons into the text
  plugins: [react({ jsxImportSource: 'eco-jsx' }), sourceRuntime(), tailwindcss()],
  optimizeDeps: { include: ['react/jsx-runtime', 'react/jsx-dev-runtime'] },
  resolve: {
    alias: {
      'eco-jsx/jsx-runtime': fileURLToPath(new URL('./src/eco-jsx/jsx-runtime.ts', import.meta.url)),
      'eco-jsx/jsx-dev-runtime': fileURLToPath(new URL('./src/eco-jsx/jsx-dev-runtime.ts', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('node_modules/three-stdlib')) return 'vendor-three'
          if (id.includes('node_modules/@react-three')) return 'vendor-r3f'
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'vendor-react'
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/zustand')) return 'vendor-ui'
        },
      },
    },
  },
})
