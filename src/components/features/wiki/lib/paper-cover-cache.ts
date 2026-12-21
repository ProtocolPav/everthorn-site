import type { PaperCoverRequest, PaperCoverResponse } from "./paper-cover.worker.ts";

/**
 * The size covers are drawn at, in CSS pixels: about the width of a wiki card,
 * so the grain is one CSS pixel wide like the paper shader at 1x.
 */
const COVER_WIDTH = 320;
const COVER_HEIGHT = 240;

const covers = new Map<string, Promise<string>>();
const drawn = new Map<string, string>();
const waiting = new Map<string, (url: string) => void>();
let worker: Worker | undefined;

async function urlFromResponse(response: PaperCoverResponse): Promise<string> {
    if ("blob" in response) return URL.createObjectURL(response.blob);

    const canvas = document.createElement("canvas");
    canvas.width = response.width;
    canvas.height = response.height;
    canvas.getContext("2d")!.putImageData(new ImageData(response.pixels, response.width, response.height), 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
    return blob ? URL.createObjectURL(blob) : canvas.toDataURL();
}

function getWorker(): Worker {
    if (!worker) {
        worker = new Worker(new URL("./paper-cover.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = async (event: MessageEvent<PaperCoverResponse>) => {
            const { key } = event.data;
            const url = await urlFromResponse(event.data);
            drawn.set(key, url);
            waiting.get(key)?.(url);
            waiting.delete(key);
        };
    }
    return worker;
}

/**
 * The image URL of a page's paper cover. Each page is drawn once, in a worker,
 * and every card that shows it gets the same image. Browser only.
 */
export function getPaperCover(slug: string, category: string): Promise<string> {
    const key = `${slug}::${category}`;
    let cover = covers.get(key);

    if (!cover) {
        cover = new Promise<string>((resolve) => {
            waiting.set(key, resolve);
            const request: PaperCoverRequest = { key, slug, category, width: COVER_WIDTH, height: COVER_HEIGHT };
            getWorker().postMessage(request);
        });
        covers.set(key, cover);
    }

    return cover;
}

/** The cover if it has already been drawn, so a card can show it on its first render. */
export function drawnPaperCover(slug: string, category: string): string | undefined {
    return drawn.get(`${slug}::${category}`);
}

