import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

// Use the installed app toolchain to load TypeScript, aliases and image imports.
// No HTTP listener, file watcher or additional test dependency is required.
export function createSourceLoader() {
  return createServer({
    configFile: false,
    root: fileURLToPath(new URL('../../', import.meta.url)),
    resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } },
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: 'custom',
  })
}
