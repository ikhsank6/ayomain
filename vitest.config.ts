import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['{apps/portal,games,packages}/**/*.test.ts'] },
})
