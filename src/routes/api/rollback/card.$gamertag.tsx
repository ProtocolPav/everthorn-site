import { createFileRoute } from "@tanstack/react-router";

import { renderCardPng } from "@/components/features/rollback/server/card-image.tsx";
import { isGamertag, loadSharedRollback } from "@/components/features/rollback/server/rollback-server.ts";

/** Rendered cards, newest last. A card only changes when the year's data is recomputed. */
const CACHE_SIZE = 200;
const CACHE_MS = 60 * 60 * 1000;
/** How long "no card yet" is remembered, so unknown names don't hit NexusCore on every request. */
const MISS_MS = 60 * 1000;
/** satori and resvg are CPU-heavy: render at most this many cards at once. */
const MAX_RENDERS = 2;

interface Cached {
    png: Uint8Array | null;
    expires: number;
}

const cache = new Map<string, Cached>();
const inFlight = new Map<string, Promise<Uint8Array | null>>();
let rendering = 0;
const waiting: Array<() => void> = [];

async function withRenderSlot<T>(work: () => Promise<T>): Promise<T> {
    if (rendering >= MAX_RENDERS) await new Promise<void>((resolve) => waiting.push(resolve));
    rendering++;
    try {
        return await work();
    } finally {
        rendering--;
        waiting.shift()?.();
    }
}

function remember(key: string, png: Uint8Array | null) {
    cache.delete(key);
    cache.set(key, { png, expires: Date.now() + (png ? CACHE_MS : MISS_MS) });
    while (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value as string);
}

async function cardFor(gamertag: string): Promise<Uint8Array | null> {
    const key = gamertag.toLowerCase();
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.png;

    let pending = inFlight.get(key);
    if (!pending) {
        pending = (async () => {
            const card = await loadSharedRollback(gamertag);
            const png = card ? await withRenderSlot(() => renderCardPng(card)) : null;
            remember(key, png);
            return png;
        })().finally(() => inFlight.delete(key));
        inFlight.set(key, pending);
    }
    return pending;
}

/**
 * GET /api/rollback/card/{gamertag}: a finished player's share card as a PNG.
 * 404 until that player has completed their Rollback, like the share page.
 */
export const Route = createFileRoute("/api/rollback/card/$gamertag")({
    server: {
        handlers: {
            GET: async ({ params }) => {
                // The router has already decoded the param.
                const gamertag = params.gamertag.replace(/\.png$/i, "");
                if (!isGamertag(gamertag)) return new Response("Not found", { status: 404 });
                const png = await cardFor(gamertag);
                if (!png) return new Response("Not found", { status: 404 });
                return new Response(png as unknown as BodyInit, {
                    headers: {
                        "Content-Type": "image/png",
                        // Titles don't change once computed; the year's data refreshes on 1 January.
                        "Cache-Control": "public, max-age=3600",
                    },
                });
            },
        },
    },
});
