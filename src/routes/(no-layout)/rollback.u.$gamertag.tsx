import { Link, createFileRoute, notFound } from "@tanstack/react-router";

import { McButton } from "@/components/features/rollback/mc/index.ts";
import { ShareCard } from "@/components/features/rollback/slides/s18-share.tsx";
import { ROLLBACK_YEAR } from "@/components/features/rollback/config.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";
import { getSharedRollback } from "@/components/features/rollback/server/rollback-server.ts";

/** A player's public Rollback card, once they've finished their own Rollback. */
function SharedRollbackPage() {
    const shared = Route.useLoaderData();
    const ground = mcGround("deepslate_tiles");
    return (
        <main
            className="flex min-h-dvh flex-col items-center justify-center gap-6 px-5 py-10"
            style={{ backgroundColor: "#1c1b20", backgroundImage: ground ? `url(${ground})` : undefined, backgroundSize: "64px 64px", imageRendering: "pixelated" }}
        >
            <div className="w-full max-w-[380px] [image-rendering:auto]">
                <ShareCard
                    gamertag={shared.gamertag}
                    xuid={shared.xuid}
                    title={shared.title}
                    banner={shared.banner}
                    stats={shared}
                    year={ROLLBACK_YEAR}
                    animated={false}
                />
            </div>
            <Link to="/rollback" className="w-full max-w-[380px] [image-rendering:auto]">
                <McButton className="h-12 w-full text-[16px]">See your own Rollback</McButton>
            </Link>
        </main>
    );
}

export const Route = createFileRoute("/(no-layout)/rollback/u/$gamertag")({
    loader: async ({ params }) => {
        const shared = await getSharedRollback({ data: params.gamertag });
        if (!shared) throw notFound();
        return shared;
    },
    component: SharedRollbackPage,
    head: ({ loaderData }) => {
        const title = loaderData ? `${loaderData.gamertag} is ${loaderData.title.name}` : "Rollback 2026";
        const description = loaderData
            ? `${loaderData.hours.toLocaleString("en-GB")} hours on Everthorn in ${ROLLBACK_YEAR}. See their Rollback.`
            : "Everthorn's year in review.";
        const image = loaderData
            ? `${import.meta.env.VITE_BASE_URL}/api/rollback/card/${encodeURIComponent(loaderData.gamertag)}`
            : `${import.meta.env.VITE_BASE_URL}/og/main.png`;
        return {
            meta: [
                { title: `${title} · Rollback ${ROLLBACK_YEAR}` },
                { property: "og:image", content: image },
                { property: "og:image:width", content: "1080" },
                { property: "og:image:height", content: "1350" },
                { name: "twitter:card", content: "summary_large_image" },
                { name: "twitter:image", content: image },
                { property: "og:title", content: title },
                { property: "og:description", content: description },
                { name: "twitter:title", content: title },
                { name: "twitter:description", content: description },
            ],
        };
    },
});
