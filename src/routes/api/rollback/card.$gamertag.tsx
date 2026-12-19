import { createFileRoute } from "@tanstack/react-router";

import { renderCardPng } from "@/lib/rollback/card-image.tsx";
import { loadSharedRollback } from "@/lib/rollback-server.ts";

/**
 * GET /api/rollback/card/{gamertag}: a finished player's share card as a PNG.
 * 404 until that player has completed their Rollback, like the share page.
 */
export const Route = createFileRoute("/api/rollback/card/$gamertag")({
    server: {
        handlers: {
            GET: async ({ params }) => {
                const gamertag = decodeURIComponent(params.gamertag).replace(/\.png$/i, "");
                if (!gamertag || gamertag.length > 32) return new Response("Not found", { status: 404 });
                const card = await loadSharedRollback(gamertag);
                if (!card) return new Response("Not found", { status: 404 });
                const png = await renderCardPng(card);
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
