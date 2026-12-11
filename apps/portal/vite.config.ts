import { defineConfig } from 'vite'
import { gzipSync } from 'node:zlib'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/, so the deploy sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    vue(),
    tailwind(),
    {
      name: 'portal-size-budget',
      apply: 'build',
      generateBundle(_options, bundle) {
        const visited = new Set<string>()
        const measure = (file: string): number => {
          const chunk = bundle[file]
          if (!chunk || chunk.type !== 'chunk' || visited.has(file)) return 0
          visited.add(file)
          return gzipSync(chunk.code).length + chunk.imports.reduce((total, dependency) => total + measure(dependency), 0)
        }
        const size = Object.values(bundle).reduce((total, item) =>
          total + (item.type === 'chunk' && item.isEntry ? measure(item.fileName) : 0), 0)
        if (size > 200_000) this.error(`Initial portal JS is ${size} gzip bytes, exceeding the 200,000-byte budget.`)
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
})
