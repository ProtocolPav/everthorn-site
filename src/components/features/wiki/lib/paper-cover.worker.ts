/// <reference lib="webworker" />
import { paperParams, renderPaper } from "./paper-cover.ts";

export interface PaperCoverRequest {
    key: string;
    slug: string;
    category: string;
    width: number;
    height: number;
}

export type PaperCoverResponse =
    | { key: string; blob: Blob }
    | { key: string; pixels: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };

/** Draws covers off the main thread, one at a time, in the order they were asked for. */
self.onmessage = async (event: MessageEvent<PaperCoverRequest>) => {
    const { key, slug, category, width, height } = event.data;
    const pixels = renderPaper(paperParams(slug, category), width, height) as Uint8ClampedArray<ArrayBuffer>;

    if (typeof OffscreenCanvas === "undefined") {
        // No OffscreenCanvas (older Safari): the page encodes the image itself.
        self.postMessage({ key, pixels, width, height } satisfies PaperCoverResponse, [pixels.buffer]);
        return;
    }

    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d")!.putImageData(new ImageData(pixels, width, height), 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.92 });
    self.postMessage({ key, blob } satisfies PaperCoverResponse);
};
