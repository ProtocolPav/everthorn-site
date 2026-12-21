import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts so tests skip the app's Start and Nitro plugins
// (which kept vitest from exiting) and can use the @/ alias.
export default defineConfig({
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
        include: ['tests/**/*.test.ts'],
    },
})
