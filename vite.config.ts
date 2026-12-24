import { defineConfig, loadEnv, type Plugin } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

/**
 * Dev server only: lets a phone open the site over plain http (Tailscale or Wi-Fi). Browsers send Sec-Fetch-Dest only
 * on https and localhost, and without it Nitro answers imported .json files with a 404 page, so the app never starts.
 */
function plainHttpDev(): Plugin {
    return {
        name: 'everthorn:plain-http-dev',
        apply: 'serve',
        configureServer(server) {
            server.middlewares.use((req, _res, next) => {
                if (!req.headers['sec-fetch-dest'] && /[?&]import(?:&|$)/.test(req.url ?? '')) {
                    req.headers['sec-fetch-dest'] = 'script'
                }
                next()
            })
        },
    }
}

export default defineConfig(({ mode }) => ({
    server: {
        allowedHosts: ['.everthorn.net', 'localhost', '.ts.net'],
    },
    resolve: {
        tsconfigPaths: true,
    },
    plugins: [
        plainHttpDev(), // before nitro, which reads the header
        nitro({
            preset: 'bun',
            // Dev server only: lets a phone on Tailscale reach the API, whose localhost address means the phone itself there.
            // Used by src/lib/nexuscore-fetcher.ts
            devProxy: {
                '/api/v1/**': {
                    target: new URL(loadEnv(mode, process.cwd()).VITE_NEXUSCORE_API_URL || 'http://localhost:8000').origin,
                    changeOrigin: true,
                },
            },
        }),
        tailwindcss(),
        tanstackStart(),
        viteReact(),
    ],
    optimizeDeps: {
        exclude: ['@resvg/resvg-js', '@resvg/resvg-js-darwin-arm64'],
    },
}))
