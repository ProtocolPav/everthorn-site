import { createFileRoute } from "@tanstack/react-router";

import { loadWikiShareInfo } from "@/components/features/wiki/server/share-info.ts";
import { renderShareImage } from "@/components/features/wiki/server/share-image.tsx";

/** Pictures kept in memory. A page's picture is drawn again after it is edited. */
const CACHE_SIZE = 50;

const pictures = new Map<string, Promise<Uint8Array>>();
/** Drawing keeps the server busy, so pictures are drawn one after another. */
let last: Promise<unknown> = Promise.resolve();

function pictureOf(key: string, draw: () => Promise<Uint8Array>): Promise<Uint8Array> {
    const known = pictures.get(key);
    if (known) return known;

    const picture = last.then(draw);
    last = picture.catch(() => undefined);
    pictures.set(key, picture);
    picture.catch(() => pictures.delete(key));
    if (pictures.size > CACHE_SIZE) pictures.delete(pictures.keys().next().value as string);
    return picture;
}

/** GET /api/image/wiki/{slug}: the share picture of a published wiki page, as a PNG. */
export const Route = createFileRoute("/api/image/wiki/$slug")({
    server: {
        handlers: {
            GET: async ({ params: { slug } }) => {
                const info = await loadWikiShareInfo(slug);
                if (!info) return new Response("Not found", { status: 404 });

                const png = await pictureOf(`${slug}@${info.updated_at}`, () => renderShareImage(slug, info));
                return new Response(png as unknown as BodyInit, {
                    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
                });
            },
        },
    },
});
