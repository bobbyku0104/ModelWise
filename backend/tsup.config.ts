import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  // The engine is TypeScript source inside the monorepo, so it is bundled in; npm packages stay external.
  noExternal: ['@modelwise/engine'],
  clean: true,
})
