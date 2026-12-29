import { describe, expect, it } from "vitest";

import { youtubeLink, youtubeVideo } from "@/lib/youtube.ts";

const ID = "dQw4w9WgXcQ";

describe("youtubeVideo", () => {
    it.each([
        `https://www.youtube.com/watch?v=${ID}`,
        `https://youtube.com/watch?list=PL123&v=${ID}`,
        `https://m.youtube.com/watch?v=${ID}`,
        `https://youtu.be/${ID}?si=abc`,
        `https://www.youtube.com/shorts/${ID}`,
        `https://www.youtube.com/live/${ID}`,
        `https://www.youtube-nocookie.com/embed/${ID}`,
        `youtu.be/${ID}`,
        `  https://youtu.be/${ID}  `,
    ])("finds the video in %s", (link) => {
        expect(youtubeVideo(link)).toEqual({ id: ID, start: 0 });
    });

    it.each([
        ["t=90", 90],
        ["t=90s", 90],
        ["t=1h2m3s", 3723],
        ["start=15", 15],
        ["t=soon", 0],
    ])("starts at %s", (query, start) => {
        expect(youtubeVideo(`https://youtu.be/${ID}?${query}`)?.start).toBe(start);
    });

    it.each([
        undefined,
        "",
        ID,
        "https://www.youtube.com/@everthorn",
        "https://www.youtube.com/watch?v=short",
        `https://example.com/watch?v=${ID}`,
        `https://notyoutube.com/watch?v=${ID}`,
        `Watch https://youtu.be/${ID}`,
    ])("finds nothing in %s", (link) => {
        expect(youtubeVideo(link)).toBeNull();
    });

    it("writes every link the same way", () => {
        expect(youtubeLink({ id: ID, start: 0 })).toBe(`https://www.youtube.com/watch?v=${ID}`);
        expect(youtubeVideo(youtubeLink({ id: ID, start: 42 }))).toEqual({ id: ID, start: 42 });
    });
});
